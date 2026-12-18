import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import nextEnv from "@next/env"
import ts from "typescript"
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"

nextEnv.loadEnvConfig(process.cwd())

function loadTypeScriptExports(filePath) {
  const source = readFileSync(filePath, "utf8")
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText
  const exports = {}
  new Function("exports", output)(exports)
  return exports
}

function getFirebaseDb() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n")
  if (Boolean(clientEmail) !== Boolean(privateKey)) {
    throw new Error("Set both FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY, or configure Application Default Credentials.")
  }

  const credential = clientEmail && privateKey
    ? cert({ projectId, clientEmail, privateKey })
    : applicationDefault()
  const app = getApps()[0] ?? initializeApp({
    credential,
    ...(projectId ? { projectId } : {}),
  })
  return getFirestore(app)
}

const baseUrl = (process.argv.find((argument) => argument.startsWith("--base-url=")) ?? "")
  .slice("--base-url=".length)
  .replace(/\/+$/, "")
if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
  throw new Error("Pass the deployed site URL with --base-url=https://www.example.com")
}

const root = process.cwd()
const { blog } = loadTypeScriptExports(resolve(root, "data/blog.ts"))
const staticSlugs = blog.map((post) => post.slug)
const snapshot = await getFirebaseDb()
  .collection("posts")
  .where("status", "==", "published")
  .select("slug")
  .get()
const slugs = [...new Set([
  ...staticSlugs,
  ...snapshot.docs.map((document) => document.data().slug).filter((slug) => typeof slug === "string" && slug),
])]
const pages = [
  { path: "/blog", slug: "" },
  ...slugs.map((slug) => ({ path: `/blog/${encodeURIComponent(slug)}`, slug })),
]

const failures = []
let completed = 0
async function worker(page) {
  const response = await fetch(`${baseUrl}${page.path}`, {
    redirect: "follow",
    headers: { "user-agent": "blog-page-rebuild/1.0" },
  })
  if (!response.ok) {
    failures.push({ path: page.path, status: response.status })
  } else if (page.slug) {
    const html = await response.text()
    const missingSchemas = ["Article", "BreadcrumbList"]
      .filter((schemaType) => !html.includes(`"@type":"${schemaType}"`))
    if (missingSchemas.length) failures.push({ path: page.path, missingSchemas })
  }
  completed += 1
}

for (let offset = 0; offset < pages.length; offset += 8) {
  await Promise.all(pages.slice(offset, offset + 8).map(worker))
  console.log(`Rebuilt ${completed}/${pages.length} blog pages`)
}

if (failures.length) {
  console.error(JSON.stringify({ failedPages: failures }, null, 2))
  process.exit(1)
}

console.log(JSON.stringify({ rebuiltPages: completed, baseUrl }, null, 2))

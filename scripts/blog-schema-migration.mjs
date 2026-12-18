import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import nextEnv from "@next/env"
import ts from "typescript"
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"

import {
  createArticleSchema,
  getArticleCity,
  getArticleFaqSchema,
} from "../lib/blog-schema.mjs"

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

function getDate(value) {
  if (value instanceof Date) return value.toISOString()
  if (value && typeof value.toDate === "function") return value.toDate().toISOString()
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date.toISOString()
  }
  return ""
}

function getImageUrl(data) {
  if (typeof data.featuredImageUrl === "string" && data.featuredImageUrl.trim()) {
    return data.featuredImageUrl.trim()
  }
  if (typeof data.featuredImageId === "string" && data.featuredImageId.trim()) {
    return `${siteConfig.url}/api/media/${encodeURIComponent(data.featuredImageId)}`
  }

  const image = data.schema?.image
  if (typeof image === "string") return image
  if (image && typeof image.url === "string") return image.url
  if (Array.isArray(image)) {
    const first = image.find((entry) => typeof entry === "string" && entry.trim())
      ?? image.find((entry) => entry && typeof entry.url === "string")
    return typeof first === "string" ? first : first?.url ?? ""
  }
  return ""
}

function getMissingFields({ title, city, image, faqSchema }) {
  const missing = []
  if (!city) missing.push("city")
  if (!image) missing.push("image")
  if (!faqSchema) missing.push("FAQ")
  if (!title) missing.push("title")
  return missing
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

const root = process.cwd()
const { blog } = loadTypeScriptExports(resolve(root, "data/blog.ts"))
const { siteConfig } = loadTypeScriptExports(resolve(root, "data/site.ts"))
const db = getFirebaseDb()
const snapshot = await db.collection("posts").where("status", "==", "published").get()

const staticPosts = blog.map((post) => ({
  source: "static",
  slug: post.slug,
  title: post.title?.trim() ?? "",
  description: post.description?.trim() ?? "",
  image: post.image?.trim() ?? "",
  content: post.contentAr ?? "",
  faqSchema: post.faqSchema,
}))
const cmsPosts = snapshot.docs.map((document) => {
  const data = document.data()
  return {
    source: "cms",
    documentId: document.id,
    ref: document.ref,
    data,
    slug: typeof data.slug === "string" ? data.slug.trim() : document.id,
    title: typeof data.title === "string" ? data.title.trim() : "",
    description: typeof data.seo?.description === "string"
      ? data.seo.description.trim()
      : typeof data.excerpt === "string" ? data.excerpt.trim() : "",
    image: getImageUrl(data),
    content: typeof data.content === "string" ? data.content : "",
    faqSchema: data.faqSchema,
  }
})
const posts = [...staticPosts, ...cmsPosts]
const audited = posts.map((post) => {
  const articleCity = getArticleCity(post.title, post.slug)
    || getArticleCity(post.description, post.slug)
  const city = articleCity || "السعودية"
  const faqSchema = getArticleFaqSchema(post.content, post.faqSchema)
  return {
    ...post,
    city,
    cityFallback: !articleCity,
    faqSchema,
    missing: getMissingFields({ title: post.title, city, image: post.image, faqSchema }),
  }
})
const blockingIssues = audited
  .filter((post) => !post.city)
  .map(({ source, documentId, slug }) => ({
    source,
    ...(documentId ? { documentId } : {}),
    slug,
    missing: ["city"],
  }))
const issuesBySource = Object.fromEntries(["static", "cms"].map((source) => {
  const sourcePosts = audited.filter((post) => post.source === source)
  return [source, {
    articles: sourcePosts.length,
    blocked: sourcePosts.filter((post) => !post.city).length,
    cityFallbacks: sourcePosts.filter((post) => post.cityFallback).length,
    missing: {
      city: sourcePosts.filter((post) => !post.city).length,
      image: sourcePosts.filter((post) => post.missing.includes("image")).length,
      FAQ: sourcePosts.filter((post) => post.missing.includes("FAQ")).length,
    },
  }]
}))
const report = {
  generatedAt: new Date().toISOString(),
  publishedCmsArticles: cmsPosts.length,
  staticArticles: staticPosts.length,
  totalArticles: posts.length,
  articlesWithIssues: blockingIssues.length,
  missing: {
    city: blockingIssues.length,
    image: audited.filter((post) => post.missing.includes("image")).length,
    FAQ: audited.filter((post) => post.missing.includes("FAQ")).length,
  },
  cityFallbacks: audited
    .filter((post) => post.cityFallback)
    .map(({ source, slug }) => ({
      source,
      slug,
      city: "السعودية",
    })),
  FAQIsOptional: true,
  issuesBySource,
  issues: blockingIssues,
}

const reportPath = resolve(root, "reports/blog-schema-predeploy-report.json")
mkdirSync(resolve(root, "reports"), { recursive: true })
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report, null, 2))
console.log(`Saved pre-deploy report: ${reportPath}`)

if (!process.argv.includes("--apply")) {
  console.log("Report only. No Firestore documents were changed.")
  process.exit(0)
}

if (blockingIssues.length) {
  console.error("Migration stopped: article city is unresolved.")
  process.exit(1)
}

const siteUrl = siteConfig.url
const updates = cmsPosts.map(({ ref, data, title, description, slug, image, content, faqSchema }) => {
  const city = getArticleCity(title, slug)
    || getArticleCity(description, slug)
    || "السعودية"
  const schema = createArticleSchema({
    title,
    slug,
    description: typeof data.seo?.description === "string"
      ? data.seo.description.trim()
      : typeof data.excerpt === "string" ? data.excerpt.trim() : "",
    image,
    city,
    datePublished: getDate(data.publishedAt) || getDate(data.createdAt)
      || getDate(data.schema?.datePublished) || "",
    dateModified: getDate(data.updatedAt) || getDate(data.schema?.dateModified) || "",
    storedSchema: data.schema && typeof data.schema === "object" ? data.schema : {},
    siteUrl,
    organizationId: `${siteUrl}/#organization`,
    websiteId: `${siteUrl}/#website`,
  })
  const generatedFaqSchema = getArticleFaqSchema(content, faqSchema)
  const questions = generatedFaqSchema?.mainEntity ?? []

  return {
    ref,
    fields: {
      schema,
      ...(generatedFaqSchema
        ? { faqSchema: { "@context": "https://schema.org", ...generatedFaqSchema } }
        : {}),
    },
    questionCount: questions.length,
  }
})

for (let offset = 0; offset < updates.length; offset += 450) {
  const batch = db.batch()
  for (const update of updates.slice(offset, offset + 450)) {
    batch.update(update.ref, update.fields)
  }
  await batch.commit()
}

console.log(JSON.stringify({
  migratedPublishedCmsArticles: updates.length,
  faqQuestionsStored: updates.reduce((total, update) => total + update.questionCount, 0),
}, null, 2))

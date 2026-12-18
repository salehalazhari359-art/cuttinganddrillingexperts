import { mkdir, readFile, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import nextEnv from "@next/env"
const { loadEnvConfig } = nextEnv

loadEnvConfig(resolve("."), true)

const { applicationDefault, cert, getApps, initializeApp } = await import("firebase-admin/app")
const { getFirestore } = await import("firebase-admin/firestore")

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n")
const hasCredentials =
  (projectId && clientEmail && privateKey)
  || process.env.GOOGLE_APPLICATION_CREDENTIALS
  || process.env.GCLOUD_PROJECT
  || process.env.GOOGLE_CLOUD_PROJECT
  || process.env.K_SERVICE

if (!hasCredentials) {
  throw new Error("Firebase credentials are not configured")
}

const credential = clientEmail && privateKey
  ? cert({ projectId, clientEmail, privateKey })
  : applicationDefault()
const app = getApps()[0] ?? initializeApp({
  credential,
  ...(projectId ? { projectId } : {}),
})
const db = getFirestore(app)

const mode = process.argv[2]
const backupDir = resolve("backups/2026-11-25")
const backupPath = resolve(backupDir, "posts-seo-backup.json")

async function exportPosts() {
  await mkdir(backupDir, { recursive: true })
  const snapshot = await db.collection("posts").get()
  const posts = snapshot.docs.map((document) => ({
    id: document.id,
    slug: document.data().slug ?? null,
    title: document.data().title ?? null,
    seo: document.data().seo ?? null,
  }))
  await writeFile(backupPath, JSON.stringify(posts, null, 2), "utf8")
  console.log(JSON.stringify({ count: posts.length, backupPath }, null, 2))
}

async function rollbackPosts() {
  const posts = JSON.parse(await readFile(backupPath, "utf8"))
  let restored = 0
  for (const post of posts) {
    await db.collection("posts").doc(post.id).set(
      {
        title: post.title,
        ...(post.seo !== null ? { seo: post.seo } : {}),
      },
      { merge: true },
    )
    restored += 1
  }
  console.log(JSON.stringify({ restored, backupPath }, null, 2))
}

if (mode === "--rollback") {
  await rollbackPosts()
} else {
  await exportPosts()
}

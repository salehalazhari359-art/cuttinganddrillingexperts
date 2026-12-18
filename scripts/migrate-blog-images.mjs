import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import nextEnv from "@next/env"
import { initializeApp, cert, getApps } from "firebase-admin/app"
import { getFirestore, FieldValue } from "firebase-admin/firestore"
import sharp from "sharp"

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDirectory, "..")
nextEnv.loadEnvConfig(projectRoot)

const sourceDirectory = process.argv[2]
if (!sourceDirectory) {
  throw new Error("Usage: node scripts/migrate-blog-images.mjs <directory>")
}

const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
if (!credentialPath || !fs.existsSync(credentialPath)) {
  throw new Error("GOOGLE_APPLICATION_CREDENTIALS does not point to a valid Firebase Admin credential")
}

const credential = JSON.parse(fs.readFileSync(credentialPath, "utf8"))
const app = getApps()[0] ?? initializeApp({
  credential: cert(credential),
  projectId: credential.project_id,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
})
const db = getFirestore(app)
function listFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name)
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath]
  })
}

function mimeType(fileName) {
  const extension = path.extname(fileName).toLowerCase();
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg"
  if (extension === ".png") return "image/png"
  if (extension === ".webp") return "image/webp"
  if (extension === ".gif") return "image/gif"
  if (extension === ".svg") return "image/svg+xml"
  if (extension === ".avif") return "image/avif"
  return "application/octet-stream"
}

const mapping = {}
const files = listFiles(sourceDirectory)
let completed = 0

for (let index = 0; index < files.length; index += 5) {
  const batch = files.slice(index, index + 5)
  await Promise.all(batch.map(async (filePath) => {
    const relativePath = path.relative(sourceDirectory, filePath).replace(/\\/g, "/")
    const publicPath = `/images/blog/${relativePath}`
    let bytes = await sharp(fs.readFileSync(filePath))
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
    if (bytes.length > 900 * 1024) {
      bytes = await sharp(bytes).webp({ quality: 68 }).toBuffer()
    }
    const hash = crypto.createHash("sha256").update(relativePath).digest("hex")
    const mediaId = hash
    if (bytes.length > 900 * 1024) {
      throw new Error(`Firestore media limit exceeded for ${relativePath}: ${bytes.length} bytes`)
    }

    const fileName = path.basename(relativePath)
    await db.collection("mediaAssets").doc(mediaId).set({
      id: mediaId,
      fileName,
      mimeType: "image/webp",
      sizeBytes: bytes.length,
      format: "webp",
      uploadedBy: "migration",
      createdAt: FieldValue.serverTimestamp(),
      data: Buffer.from(bytes),
      public: true,
    }, { merge: true })

    mapping[publicPath] = `/api/media/${mediaId}`
    completed += 1
  }))
  console.log(`Migrated ${completed}/${files.length}`)
}

fs.writeFileSync(
  path.join(projectRoot, "data", "blog-media-map.json"),
  `${JSON.stringify(mapping, null, 2)}\n`,
)

console.log(`Done: ${completed} blog images migrated`)

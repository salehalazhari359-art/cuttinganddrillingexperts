import { readFile, stat } from "node:fs/promises"
import { resolve } from "node:path"
import vm from "node:vm"
import ts from "typescript"
import nextEnv from "@next/env"

nextEnv.loadEnvConfig(process.cwd(), true)

const { applicationDefault, cert, getApps, initializeApp } = await import("firebase-admin/app")
const { Timestamp, getFirestore } = await import("firebase-admin/firestore")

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

const app = getApps()[0] ?? initializeApp({
  credential: clientEmail && privateKey
    ? cert({ projectId, clientEmail, privateKey })
    : applicationDefault(),
  ...(projectId ? { projectId } : {}),
})
const postsCollection = getFirestore(app).collection("posts")
const argumentsSet = new Set(process.argv.slice(2))
const limitValue = process.argv.slice(2).find((argument) => argument.startsWith("--limit="))?.slice(8)
const limit = argumentsSet.has("--all")
  ? Number.POSITIVE_INFINITY
  : limitValue === undefined ? 5 : Number(limitValue)
const batchSize = 10
const shouldWrite = argumentsSet.has("--write")
const backupPath = process.argv.slice(2).find((argument) => argument.startsWith("--backup="))?.slice(9)
const additionalSourcePath = process.argv.slice(2)
  .find((argument) => argument.startsWith("--additional-source="))
  ?.slice("--additional-source=".length)

if ((!Number.isInteger(limit) && limit !== Number.POSITIVE_INFINITY) || limit < 1) {
  throw new Error("Use a positive --limit=N or --all")
}
if (shouldWrite) {
  if (!backupPath) throw new Error("A verified Firestore backup is required with --backup=<path>")
  const backup = await stat(backupPath)
  if (!backup.isFile() || backup.size === 0) throw new Error("The Firestore backup file is missing or empty")
}

const [blogSource, mediaMapSource, additionalSource] = await Promise.all([
  readFile(resolve("data/blog.ts"), "utf8"),
  readFile(resolve("data/blog-media-map.json"), "utf8"),
  additionalSourcePath ? readFile(additionalSourcePath, "utf8") : Promise.resolve("[]"),
])
const transpiled = ts.transpileModule(blogSource, {
  fileName: "data/blog.ts",
  reportDiagnostics: true,
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
})
const syntaxErrors = (transpiled.diagnostics ?? []).filter(
  (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
)
if (syntaxErrors.length) {
  throw new Error(`Unable to parse data/blog.ts: ${syntaxErrors.map((error) => ts.flattenDiagnosticMessageText(error.messageText, "\n")).join("; ")}`)
}

const legacyModule = { exports: {} }
vm.runInNewContext(transpiled.outputText, { exports: legacyModule.exports }, { filename: "data/blog.ts" })
const legacyPosts = legacyModule.exports.blog
if (!Array.isArray(legacyPosts)) throw new Error("data/blog.ts does not export a blog article array")
const additionalPosts = JSON.parse(additionalSource)
if (!Array.isArray(additionalPosts)) {
  throw new Error("The additional article source must contain a JSON array")
}
const sourcePosts = [...legacyPosts, ...additionalPosts]

const mediaMap = JSON.parse(mediaMapSource)
const siteUrl = "https://www.cuttinganddrillingexperts.com"
const getBlogMediaUrl = (source) => {
  const normalized = source.trim().replace(/&amp;/gi, "&")
  const originIndex = normalized.indexOf("/images/blog/")
  const staticPath = originIndex >= 0 ? normalized.slice(originIndex) : normalized
  return mediaMap[staticPath] ?? source
}

function getTimestamp(value, fallback, slug, field) {
  const date = new Date(value || fallback)
  if (!Number.isFinite(date.getTime())) {
    throw new Error(`Article ${slug} has an invalid ${field} date`)
  }
  return Timestamp.fromDate(date)
}

function getRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {}
}

function createPostData(post) {
  const slug = typeof post.slug === "string" ? post.slug.trim() : ""
  if (!slug || slug.includes("/") || slug.includes("\\")) {
    throw new Error("An article is missing a valid slug")
  }
  if (typeof post.title !== "string" || !post.title.trim()) {
    throw new Error(`Article ${slug} is missing a title`)
  }
  if (typeof post.contentAr !== "string") {
    throw new Error(`Article ${slug} is missing its article content`)
  }

  const schema = getRecord(post.schema)
  const keywords = Array.isArray(schema.keywords)
    ? schema.keywords.filter((keyword) => typeof keyword === "string")
    : []
  const tags = Array.isArray(post.tags)
    ? post.tags.filter((tag) => typeof tag === "string")
    : keywords
  const mainEntity = getRecord(schema.mainEntityOfPage)
  const content = post.contentAr.replace(
    /(<img\b[^>]*\bsrc\s*=\s*)(["'])([^"']+)\2/gi,
    (_match, prefix, quote, source) => `${prefix}${quote}${getBlogMediaUrl(source)}${quote}`,
  )
  const publishedAt = getTimestamp(post.publishedAt ?? post.date, post.date, slug, "published")
  const updatedAt = getTimestamp(post.updatedAt ?? schema.dateModified, post.date, slug, "updated")
  const createdAt = getTimestamp(post.createdAt ?? schema.datePublished, post.date, slug, "created")
  const featuredImageId = typeof post.featuredImageId === "string" ? post.featuredImageId : ""
  const featuredImageUrl = featuredImageId
    ? ""
    : typeof post.featuredImageUrl === "string"
      ? post.featuredImageUrl
      : typeof post.image === "string" ? getBlogMediaUrl(post.image) : ""
  const inlineImageIds = Array.isArray(post.inlineImageIds)
    ? [...new Set(post.inlineImageIds.filter((id) => typeof id === "string" && id && id !== featuredImageId))]
    : []
  const sourceSeo = getRecord(post.seo)
  const title = post.title.trim()
  const description = typeof post.description === "string" ? post.description.trim() : ""

  return {
    title,
    slug,
    excerpt: description,
    content,
    category: typeof post.category === "string"
      ? post.category
      : typeof schema.articleSection === "string" ? schema.articleSection : "",
    tags,
    status: "published",
    featuredImageId,
    featuredImageUrl,
    inlineImageIds,
    projectPost: true,
    schema,
    ...(post.faqSchema ? { faqSchema: getRecord(post.faqSchema) } : {}),
    seo: {
      focusKeyword: typeof sourceSeo.focusKeyword === "string" ? sourceSeo.focusKeyword : tags[0] ?? "",
      title: typeof sourceSeo.title === "string"
        ? sourceSeo.title
        : typeof schema.headline === "string" ? schema.headline : title,
      description: typeof sourceSeo.description === "string"
        ? sourceSeo.description
        : description,
      canonicalUrl: typeof sourceSeo.canonicalUrl === "string"
        ? sourceSeo.canonicalUrl
        : typeof mainEntity["@id"] === "string"
          ? mainEntity["@id"]
          : typeof schema.url === "string" ? schema.url : `${siteUrl}/blog/${slug}`,
      robots: typeof sourceSeo.robots === "string" ? sourceSeo.robots : "index,follow",
      ogTitle: typeof sourceSeo.ogTitle === "string" ? sourceSeo.ogTitle : "",
      ogDescription: typeof sourceSeo.ogDescription === "string" ? sourceSeo.ogDescription : "",
      ogImage: typeof sourceSeo.ogImage === "string" ? sourceSeo.ogImage : "",
      facebookTitle: typeof sourceSeo.facebookTitle === "string" ? sourceSeo.facebookTitle : "",
      twitterTitle: typeof sourceSeo.twitterTitle === "string" ? sourceSeo.twitterTitle : "",
    },
    publishedAt,
    updatedAt,
    createdAt,
  }
}

const sourceSlugs = new Set()
for (const post of sourcePosts) {
  const slug = typeof post.slug === "string" ? post.slug.trim() : ""
  if (!slug || sourceSlugs.has(slug)) {
    throw new Error(`data/blog.ts contains an empty or duplicate article slug: ${slug || "(empty)"}`)
  }
  sourceSlugs.add(slug)
  createPostData(post)
}

const existingSnapshot = await postsCollection.select("slug").get()
const existingSlugs = new Set()
for (const document of existingSnapshot.docs) {
  existingSlugs.add(document.id)
  const slug = document.get("slug")
  if (typeof slug === "string") existingSlugs.add(slug.trim())
}
const candidates = sourcePosts.filter((post) => !existingSlugs.has(post.slug.trim()))
const postsToProcess = candidates.slice(0, limit)

if (!shouldWrite) {
  console.log(JSON.stringify({
    mode: "dry-run",
    firestorePostsChecked: existingSnapshot.size,
    legacySourceArticles: legacyPosts.length,
    additionalSourceArticles: additionalPosts.length,
    existingSlugsSkipped: sourcePosts.length - candidates.length,
    missingPosts: candidates.length,
    selectedForNextRun: postsToProcess.length,
    selectedSlugs: postsToProcess.map((post) => post.slug),
    nextStep: postsToProcess.length
      ? `node scripts/migrate-legacy-posts-to-firestore.mjs --write --limit=${postsToProcess.length}`
      : "No migration is needed.",
  }, null, 2))
} else {
  let created = 0
  let skipped = 0
  for (const [index, post] of postsToProcess.entries()) {
    const slug = post.slug.trim()
    const matchingSlug = await postsCollection.where("slug", "==", slug).limit(1).get()
    if (!matchingSlug.empty) {
      skipped += 1
      continue
    }

    try {
      await postsCollection.doc(slug).create(createPostData(post))
      created += 1
      if (created % batchSize === 0 && index < postsToProcess.length - 1) {
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 1000))
      }
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        (error.code === 6 || error.code === "already-exists")
      ) {
        skipped += 1
        continue
      }
      console.error(`Unable to create article ${slug}; no existing document was overwritten.`, error)
      throw error
    }
  }
  console.log(JSON.stringify({
    mode: "write",
    firestorePostsChecked: existingSnapshot.size,
    legacySourceArticles: legacyPosts.length,
    additionalSourceArticles: additionalPosts.length,
    missingPostsBeforeRun: candidates.length,
    created,
    skippedAfterSlugRecheck: skipped,
    missingPostsAfterRun: candidates.length - created,
  }, null, 2))
}

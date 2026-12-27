import "server-only"

import { cache } from "react"
import { unstable_cache } from "next/cache"

import { hasFirebaseAdminConfig, getAdminDb } from "@/lib/firebase-admin"
import { getPublishedCmsBlogPostCacheTag } from "@/lib/blog-cache-tags.mjs"
import { normalizeBlogMedia } from "@/lib/blog-media"
import { siteConfig } from "@/data/site"

export type CmsBlogPost = {
  title: string
  slug: string
  date: string
  updatedAt?: string
  canonicalUrl?: string
  image: string
  description: string
  seoTitle?: string
  ogTitle?: string
  facebookTitle?: string
  ogDescription?: string
  twitterTitle?: string
  contentAr: string
  schema: Record<string, unknown>
  faqSchema?: Record<string, unknown>
}

type PublicCmsBlogMedia =
  | { storageUrl: string }
  | { imageBase64: string; mimeType: string }
  | { empty: true }

let lastKnownPublishedCmsPosts: CmsBlogPost[] | undefined
const lastKnownPublishedCmsPostsBySlug = new Map<string, CmsBlogPost>()
let warnedMissingFirebaseAdminConfig = false

export function normalizeBlogSlug(slug: string): string {
  try {
    return decodeURIComponent(slug)
  } catch {
    return slug
  }
}

function warnMissingFirebaseAdminConfig() {
  if (warnedMissingFirebaseAdminConfig) return
  warnedMissingFirebaseAdminConfig = true
  console.warn("Firebase Admin credentials are unavailable; using static blog content.")
}

function getDate(value: unknown): Date | undefined {
  if (value instanceof Date) return value
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? undefined : date
  }
  if (value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function") {
    const date = value.toDate()
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date : undefined
  }
  return undefined
}

function getRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {}
}

function getMediaBytes(value: unknown): Uint8Array | undefined {
  if (value instanceof Uint8Array) return value
  if (
    value
    && typeof value === "object"
    && "toUint8Array" in value
    && typeof value.toUint8Array === "function"
  ) {
    const bytes = value.toUint8Array()
    return bytes instanceof Uint8Array ? bytes : undefined
  }
  return undefined
}

function normalizeCmsBlogPost(
  value: unknown,
  includeContent: boolean,
): { post: CmsBlogPost; updatedAt: number } | undefined {
  const data = getRecord(value)
  const title = typeof data.title === "string" ? data.title.trim() : ""
  const slug = typeof data.slug === "string" ? data.slug.trim() : ""
  if (!title || !slug) return

  const seo = getRecord(data.seo)
  const storedSchema = getRecord(data.schema)
  const publishedDate = getDate(data.publishedAt)
  const updatedDate = getDate(data.updatedAt) ?? publishedDate
  const createdDate = getDate(data.createdAt)
  const storedPublishedDate = getDate(storedSchema.datePublished)
  const storedModifiedDate = getDate(storedSchema.dateModified)
  const date = publishedDate?.toISOString() ??
    createdDate?.toISOString() ??
    storedPublishedDate?.toISOString() ??
    ""
  const description = typeof seo.description === "string" && seo.description.trim()
    ? seo.description.trim()
    : typeof data.excerpt === "string" ? data.excerpt.trim() : ""
  const featuredImageId = typeof data.featuredImageId === "string" ? data.featuredImageId : ""
  const featuredImageUrl = typeof data.featuredImageUrl === "string" ? data.featuredImageUrl : ""
  const defaultCanonicalUrl = `${siteConfig.url}/blog/${slug}`
  const canonicalUrl = typeof seo.canonicalUrl === "string" &&
    seo.canonicalUrl.startsWith(`${siteConfig.url}/blog/`)
    ? seo.canonicalUrl
    : defaultCanonicalUrl
  const storedImage = storedSchema.image
  const storedImageObject = getRecord(storedImage)
  const storedImageUrl = typeof storedImage === "string"
    ? storedImage
    : typeof storedImageObject.url === "string" ? storedImageObject.url : ""
  const image = featuredImageId
    ? `/api/media/${encodeURIComponent(featuredImageId)}`
    : featuredImageUrl || storedImageUrl || "/images/hero/hero-1.jpg"
  const imageUrl = image.startsWith("http") ? image : `${siteConfig.url}${image}`
  const tags = Array.isArray(data.tags)
    ? data.tags.filter((tag): tag is string => typeof tag === "string")
    : []
  const storedKeywords = Array.isArray(storedSchema.keywords)
    ? storedSchema.keywords.filter((keyword): keyword is string => typeof keyword === "string")
    : []
  const storedMainEntity = getRecord(storedSchema.mainEntityOfPage)
  const storedAuthor = Object.keys(getRecord(storedSchema.author)).length
    ? storedSchema.author
    : { "@type": "Organization", name: siteConfig.name }
  const storedPublisher = Object.keys(getRecord(storedSchema.publisher)).length
    ? storedSchema.publisher
    : { "@type": "Organization", name: siteConfig.name }
  const faqSchema = includeContent ? getRecord(data.faqSchema) : {}
  const schema = {
    ...storedSchema,
    "@context": storedSchema["@context"] ?? "https://schema.org",
    "@type": storedSchema["@type"] ?? "Article",
    headline: title,
    description,
    image: Object.keys(storedImageObject).length
      ? { ...storedImageObject, url: imageUrl }
      : imageUrl,
    ...(typeof storedSchema.datePublished === "string" || date
      ? { datePublished: typeof storedSchema.datePublished === "string" ? storedSchema.datePublished : date }
      : {}),
    ...(updatedDate || storedModifiedDate
      ? { dateModified: updatedDate?.toISOString() ?? storedModifiedDate?.toISOString() }
      : {}),
    mainEntityOfPage: {
      ...storedMainEntity,
      "@type": storedMainEntity["@type"] ?? "WebPage",
      "@id": canonicalUrl,
    },
    url: canonicalUrl,
    author: storedAuthor,
    publisher: storedPublisher,
    articleSection: typeof data.category === "string" && data.category
      ? data.category
      : storedSchema.articleSection,
    keywords: tags.length ? tags : storedKeywords,
    inLanguage: storedSchema.inLanguage ?? "ar",
  }

  const post: CmsBlogPost = {
    title,
    slug,
    date,
    ...(updatedDate ? { updatedAt: updatedDate.toISOString() } : {}),
    canonicalUrl,
    image,
    description,
    ...(typeof seo.title === "string" ? { seoTitle: seo.title.trim() } : {}),
    ...(typeof seo.ogTitle === "string" ? { ogTitle: seo.ogTitle.trim() } : {}),
    ...(typeof seo.facebookTitle === "string" ? { facebookTitle: seo.facebookTitle.trim() } : {}),
    ...(typeof seo.ogDescription === "string" ? { ogDescription: seo.ogDescription.trim() } : {}),
    ...(typeof seo.twitterTitle === "string" ? { twitterTitle: seo.twitterTitle.trim() } : {}),
    contentAr: includeContent && typeof data.content === "string" ? data.content : "",
    schema,
    ...(Object.keys(faqSchema).length ? { faqSchema } : {}),
  }

  return {
    post: normalizeBlogMedia(post),
    updatedAt: updatedDate?.getTime() ?? publishedDate?.getTime() ?? 0,
  }
}

const loadPublishedCmsBlogPosts = unstable_cache(async (): Promise<CmsBlogPost[]> => {
  const snapshot = await getAdminDb()
    .collection("posts")
    .where("status", "==", "published")
    .select(
      "title",
      "slug",
      "publishedAt",
      "updatedAt",
      "createdAt",
      "seo",
      "excerpt",
      "featuredImageId",
      "featuredImageUrl",
      "schema",
      "tags",
      "category",
    )
    .get()
  const postsBySlug = new Map<string, { post: CmsBlogPost; updatedAt: number }>()

  snapshot.docs.forEach((document) => {
    try {
      const normalized = normalizeCmsBlogPost(document.data(), false)
      if (!normalized) return

      const existingPost = postsBySlug.get(normalized.post.slug)
      if (!existingPost || normalized.updatedAt >= existingPost.updatedAt) {
        postsBySlug.set(normalized.post.slug, normalized)
      }
    } catch (error) {
      console.error(`Unable to normalize published CMS post ${document.id}; continuing with other posts.`, error)
    }
  })

  return [...postsBySlug.values()].map(({ post }) => post)
}, ["published-cms-blog-posts"], {
  revalidate: 604800,
  tags: ["published-cms-blog-posts"],
})

const loadPublishedCmsBlogPostBySlug = (slug: string) => unstable_cache(async () => {
  const postsCollection = getAdminDb().collection("posts")
  const slugDocument = await postsCollection.doc(slug).get()
  const snapshots = slugDocument.exists
    ? [slugDocument]
    : (await postsCollection.where("slug", "==", slug).limit(1).get()).docs
  let latestPost: { post: CmsBlogPost; updatedAt: number } | undefined

  for (const document of snapshots) {
    try {
      const data = document.data()
      if (!data) continue
      if (data.status !== "published" || data.slug !== slug) continue

      const normalized = normalizeCmsBlogPost(data, true)
      if (!normalized) continue

      if (!latestPost || normalized.updatedAt >= latestPost.updatedAt) {
        latestPost = normalized
      }
    } catch (error) {
      console.error(`Unable to normalize published CMS post ${document.id}.`, error)
    }
  }

  return latestPost?.post ?? null
}, ["published-cms-blog-post-by-slug-v2", slug], {
  revalidate: 86400,
  tags: [getPublishedCmsBlogPostCacheTag(slug)],
})()

const readPublicCmsBlogMedia = async (id: string): Promise<PublicCmsBlogMedia | null> => {
  const db = getAdminDb()
  const snapshot = await db.collection("mediaAssets").doc(id).get()
  if (!snapshot.exists) return null

  const data = snapshot.data()
  if (data?.public !== true) {
    const [featuredPosts, inlinePosts] = await Promise.all([
      db.collection("posts")
        .where("featuredImageId", "==", id)
        .select("status")
        .get(),
      db.collection("posts")
        .where("inlineImageIds", "array-contains", id)
        .select("status")
        .get(),
    ])
    const hasPublishedPost = [...featuredPosts.docs, ...inlinePosts.docs]
      .some((post) => post.data().status === "published")
    if (!hasPublishedPost) return null
  }

  if (typeof data?.storageUrl === "string" && data.storageUrl) {
    return { storageUrl: data.storageUrl }
  }

  const imageBytes = data?.data
  if (!imageBytes) return { empty: true }
  const bytes = getMediaBytes(imageBytes)
  if (!bytes) throw new TypeError("Stored blog media data is not a byte array")

  return {
    imageBase64: Buffer.from(bytes).toString("base64"),
    mimeType: typeof data?.mimeType === "string" ? data.mimeType : "image/webp",
  }
}

// In-process cache for media lookups. Successful lookups only: a missing or
// not-yet-attached media id is never cached, so a freshly uploaded image shows
// immediately. This keeps repeated image requests on a warm function instance
// from re-reading Firestore (one document read plus two queries per image).
const MEDIA_LOOKUP_TTL_MS = 60 * 60 * 1000
const MEDIA_LOOKUP_LIMIT = 80
const mediaLookupCache = new Map<string, { value: PublicCmsBlogMedia; expiresAt: number }>()

const loadPublicCmsBlogMedia = async (id: string): Promise<PublicCmsBlogMedia | null> => {
  const cached = mediaLookupCache.get(id)
  if (cached) {
    if (cached.expiresAt > Date.now()) return cached.value
    mediaLookupCache.delete(id)
  }

  const value = await readPublicCmsBlogMedia(id)
  if (!value) return null

  mediaLookupCache.set(id, { value, expiresAt: Date.now() + MEDIA_LOOKUP_TTL_MS })
  if (mediaLookupCache.size > MEDIA_LOOKUP_LIMIT) {
    const oldest = mediaLookupCache.keys().next().value
    if (oldest !== undefined) mediaLookupCache.delete(oldest)
  }

  return value
}

export const getPublicCmsBlogMedia = cache(async (id: string) => {
  return loadPublicCmsBlogMedia(id)
})

export const getPublishedCmsBlogPost = cache(async (slug: string): Promise<CmsBlogPost | undefined> => {
  const normalizedSlug = normalizeBlogSlug(slug)
  if (!hasFirebaseAdminConfig()) {
    warnMissingFirebaseAdminConfig()
    return lastKnownPublishedCmsPostsBySlug.get(normalizedSlug)
  }

  try {
    const post = await loadPublishedCmsBlogPostBySlug(normalizedSlug)
    if (post) {
      lastKnownPublishedCmsPostsBySlug.set(normalizedSlug, post)
      return post
    }

    lastKnownPublishedCmsPostsBySlug.delete(normalizedSlug)
    return undefined
  } catch (error) {
    console.error(`Unable to load published CMS blog post ${normalizedSlug}; preserving the last successful result.`, error)
    const cachedPost = lastKnownPublishedCmsPostsBySlug.get(normalizedSlug)
    if (cachedPost) return cachedPost
    throw error
  }
})

export const getPublishedCmsBlogPosts = cache(async (): Promise<CmsBlogPost[]> => {
  if (!hasFirebaseAdminConfig()) {
    warnMissingFirebaseAdminConfig()
    return lastKnownPublishedCmsPosts ?? []
  }

  try {
    const posts = await loadPublishedCmsBlogPosts()
    lastKnownPublishedCmsPosts = posts
    return posts
  } catch (error) {
    console.error("Unable to load published CMS blog posts; preserving the last successful result.", error)
    if (lastKnownPublishedCmsPosts) return lastKnownPublishedCmsPosts
    throw error
  }
})

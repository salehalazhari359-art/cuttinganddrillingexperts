"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  Bytes,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  startAfter,
  updateDoc,
  type QueryDocumentSnapshot,
  where,
} from "firebase/firestore"
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth"
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react"

import { auth, db, hasFirebaseWebConfig } from "@/lib/firebase"
import { getFeaturedImageUrlFromPostData } from "@/lib/blog-admin-media.mjs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PublicationTime } from "@/components/blog/publication-time"

type PostStatus = "draft" | "published" | "scheduled"
type PostTimestamp = Date | string | { toDate?: () => Date } | null

type CategoryItem = { id: string; name: string; slug: string; description: string }
type TagItem = { id: string; name: string; slug: string }
type MediaItem = {
  id: string
  fileName: string
  mimeType: string
  width: number
  height: number
  sizeBytes: number
  url?: string
  data?: Uint8Array
}

type LegacyBlogIndexItem = {
  title: string
  slug: string
  date: string
  image: string
  description: string
  category: string
  tags: string[]
  seo: BlogPost["seo"]
}

type LegacyBlogArticle = LegacyBlogIndexItem & {
  contentAr: string
  schema: Record<string, unknown>
  faqSchema: Record<string, unknown> | null
}
type AdminPostPage = {
  posts: Array<{ id: string; [key: string]: unknown }>
  nextCursor: string | null
  hasMore: boolean
  stats?: {
    total: number
    published: number
    drafts: number
    scheduled: number
    categories: number
    media: number
  }
}
type AdminLibraryPage = {
  categories: CategoryItem[]
  tags: TagItem[]
  media: Array<Omit<MediaItem, "data" | "url"> & { dataBase64: string }>
  nextCursor: string | null
  hasMore: boolean
}

type InlineImageBlock = {
  id: string
  mediaId: string
  src: string
  alt: string
  caption: string
  alignment: "left" | "center" | "right"
  width: number
  markup: string
}

type BlogPost = {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  category: string
  tags: string[]
  status: PostStatus
  featuredImageId?: string
  featuredImageUrl: string
  publishedDate: string
  sourceSchemaJson: string
  faqSchemaJson: string
  isProjectPost: boolean
  legacyDetailsLoaded: boolean
  seo: {
    focusKeyword: string
    title: string
    description: string
    canonicalUrl: string
    robots: string
    ogTitle: string
    ogDescription: string
    ogImage: string
    facebookTitle: string
    twitterTitle: string
  }
  createdAt?: PostTimestamp
  updatedAt?: PostTimestamp
  publishedAt?: PostTimestamp
  sourceData?: Record<string, unknown>
}

type BlogEditor = { id?: string } & Omit<BlogPost, "id">

type InlineImageAlignment = InlineImageBlock["alignment"]
const POSTS_PER_PAGE = 20

let cachedBlogReferences:
  | { expiresAt: number; categories: CategoryItem[]; tags: TagItem[] }
  | undefined

function cacheBlogReferences(categories: CategoryItem[], tags: TagItem[]) {
  cachedBlogReferences = {
    expiresAt: Date.now() + 5 * 60 * 1000,
    categories,
    tags,
  }
}

async function convertImageToWebp(
  image: HTMLImageElement,
  maxBytes = 900 * 1024,
) {
  const candidates = [
    { maxSide: 1600, quality: 0.82 },
    { maxSide: 1280, quality: 0.72 },
    { maxSide: 1024, quality: 0.62 },
    { maxSide: 800, quality: 0.52 },
  ]

  for (const candidate of candidates) {
    const canvas = document.createElement("canvas")
    const scale = Math.min(1, candidate.maxSide / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))

    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("تعذر إنشاء Canvas")

    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (value) => {
          if (value) resolve(value)
          else reject(new Error("تعذر تحويل الصورة إلى WebP"))
        },
        "image/webp",
        candidate.quality,
      )
    })

    if (blob.size <= maxBytes) {
      return { blob, canvas }
    }
  }

  throw new Error("حجم الصورة لا يناسب حد Firestore الآمن، استخدم صورة أصغر أو أكثر ضغطًا")
}

function invalidateBlogReferences() {
  cachedBlogReferences = undefined
}

async function requestAdminLibrary(cursor?: string | null, includeReferences = false) {
  const currentUser = auth.currentUser
  if (!currentUser) throw new Error("Admin session is no longer available")

  const params = new URLSearchParams()
  if (cursor) params.set("cursor", cursor)
  if (includeReferences) params.set("includeReferences", "1")
  const response = await fetch(`/api/blog/admin-library?${params.toString()}`, {
    headers: { Authorization: `Bearer ${await currentUser.getIdToken()}` },
    cache: "no-store",
  })
  const result = await response.json() as AdminLibraryPage & { error?: string; code?: string }
  if (!response.ok) {
    const error = new Error(result.error ?? `Unable to load blog library: ${response.status}`)
    if (result.code) Object.assign(error, { code: result.code })
    throw error
  }
  return result
}

function mediaItemFromApi(item: AdminLibraryPage["media"][number]): MediaItem {
  const bytes = mediaBytesFromBase64(item.dataBase64)
  const url = bytes.length
    ? URL.createObjectURL(new Blob([bytes], { type: item.mimeType }))
    : undefined
  return { ...item, data: bytes, url }
}

function mediaBytesFromBase64(value: string) {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function getAdminLoadError(error: unknown, fallback: string) {
  const code = error && typeof error === "object" && "code" in error
    ? String(error.code).toLowerCase()
    : ""
  const message = error instanceof Error ? error.message.toLowerCase() : ""
  if (
    code === "8"
    || code.includes("resource-exhausted")
    || message.includes("resource_exhausted")
    || message.includes("resource-exhausted")
  ) {
    return "تم استنفاد حصة قراءة Firestore. انتظر تجدد الحصة ثم أعد المحاولة."
  }
  return error instanceof Error ? `${fallback} (${error.message})` : fallback
}

const defaultSeo = {
  focusKeyword: "",
  title: "",
  description: "",
  canonicalUrl: "",
  robots: "index,follow",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  facebookTitle: "",
  twitterTitle: "",
}

const emptyPost: Omit<BlogPost, "id"> = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: "",
  tags: [],
  status: "draft",
  featuredImageUrl: "",
  publishedDate: "",
  sourceSchemaJson: "{}",
  faqSchemaJson: "{}",
  isProjectPost: false,
  legacyDetailsLoaded: true,
  seo: { ...defaultSeo },
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

function getTimestampValue(value?: PostTimestamp) {
  if (!value) return 0
  if (value instanceof Date) return value.getTime()
  if (typeof value === "string") {
    const timestamp = Date.parse(value)
    return Number.isNaN(timestamp) ? 0 : timestamp
  }
  return value.toDate?.().getTime?.() ?? 0
}

function timestampToIso(value?: PostTimestamp) {
  const timestamp = getTimestampValue(value)
  return timestamp ? new Date(timestamp).toISOString() : null
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = ""
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return btoa(binary)
}

function isValidImageBytes(bytes: Uint8Array, mimeType: string) {
  if (!bytes.length || !mimeType.startsWith("image/")) return false
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...bytes.subarray(start, start + length))
  if (mimeType === "image/png") {
    return bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)
  }
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }
  if (mimeType === "image/gif") return /^GIF8[79]a$/.test(ascii(0, 6))
  if (mimeType === "image/webp") return bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP"
  if (mimeType === "image/bmp") return bytes.length >= 2 && ascii(0, 2) === "BM"
  if (mimeType === "image/avif") {
    return bytes.length >= 12 && ascii(4, 4) === "ftyp" && /^(avif|avis)$/.test(ascii(8, 4))
  }
  if (mimeType === "image/svg+xml") {
    return new TextDecoder().decode(bytes.subarray(0, 1024)).trimStart().startsWith("<")
      && /<svg(?:\s|>)/i.test(new TextDecoder().decode(bytes.subarray(0, 4096)))
  }
  return false
}

function serializeBackupValue(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString()
  if (value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function") {
    const date = value.toDate()
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date.toISOString() : null
  }
  if (Array.isArray(value)) return value.map(serializeBackupValue)
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, serializeBackupValue(child)]),
    )
  }
  if (typeof value === "bigint") return value.toString()
  return value
}

function getPublishedDateTime(post: BlogPost) {
  if (post.publishedAt) {
    const timestamp = getTimestampValue(post.publishedAt)
    if (Number.isFinite(timestamp)) return new Date(timestamp).toISOString()
  }
  return post.publishedDate || getDateInputValue(post.createdAt)
}

function getDateInputValue(value?: PostTimestamp) {
  if (!value) return ""
  const date = value instanceof Date
    ? value
    : typeof value === "string" ? new Date(value) : value.toDate?.()
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : ""
}

function dateInputToTimestamp(value: string) {
  return value ? new Date(`${value}T12:00:00.000Z`) : null
}

function formatDate(value?: { toDate?: () => Date } | null | Date) {
  if (!value) return "غير محدد"
  const date = value instanceof Date ? value : value.toDate?.() ?? new Date(value as never)
  if (Number.isNaN(date.getTime())) return "غير محدد"
  return new Intl.DateTimeFormat("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

function getRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {}
}

function getJsonString(value: unknown) {
  return Object.keys(getRecord(value)).length
    ? JSON.stringify(value, null, 2)
    : "{}"
}

function getLegacyPost(post: LegacyBlogIndexItem, article?: LegacyBlogArticle): BlogPost {
  const schema = article?.schema ?? {}
  const legacyDate = dateInputToTimestamp(post.date)

  return {
    id: `project:${post.slug}`,
    title: post.title,
    slug: post.slug,
    excerpt: post.description,
    content: article?.contentAr ?? "",
    category: post.category,
    tags: post.tags,
    status: "published",
    featuredImageUrl: post.image,
    publishedDate: post.date,
    sourceSchemaJson: getJsonString(schema),
    faqSchemaJson: getJsonString(article?.faqSchema),
    isProjectPost: true,
    legacyDetailsLoaded: Boolean(article),
    seo: { ...defaultSeo, ...post.seo },
    createdAt: legacyDate,
    updatedAt: legacyDate,
  }
}

function mergeLegacyPost(legacyPost: BlogPost, cmsPost: BlogPost): BlogPost {
  const seo = Object.fromEntries(
    Object.keys(defaultSeo).map((key) => [
      key,
      cmsPost.seo[key as keyof BlogPost["seo"]] || legacyPost.seo[key as keyof BlogPost["seo"]],
    ]),
  ) as BlogPost["seo"]

  return {
    ...legacyPost,
    ...cmsPost,
    id: cmsPost.id,
    excerpt: cmsPost.excerpt || legacyPost.excerpt,
    content: cmsPost.content || legacyPost.content,
    category: cmsPost.category || legacyPost.category,
    tags: cmsPost.tags.length ? cmsPost.tags : legacyPost.tags,
    featuredImageId: cmsPost.featuredImageId,
    featuredImageUrl: cmsPost.featuredImageUrl || legacyPost.featuredImageUrl,
    publishedDate: cmsPost.publishedDate || legacyPost.publishedDate,
    sourceSchemaJson: cmsPost.sourceSchemaJson !== "{}"
      ? cmsPost.sourceSchemaJson
      : legacyPost.sourceSchemaJson,
    faqSchemaJson: cmsPost.faqSchemaJson !== "{}"
      ? cmsPost.faqSchemaJson
      : legacyPost.faqSchemaJson,
    isProjectPost: true,
    legacyDetailsLoaded: legacyPost.legacyDetailsLoaded || cmsPost.legacyDetailsLoaded,
    seo,
  }
}

function normalizePostFromDoc(
  docId: string,
  data: Record<string, unknown>,
  includeContent = true,
): BlogPost {
  const seoData = getRecord(data.seo)
  const createdAt = data.createdAt as PostTimestamp
  const publishedAt = data.publishedAt as PostTimestamp
  const schema = data.schema
  const faqSchema = data.faqSchema

  const featuredImageId = typeof data.featuredImageId === "string" ? data.featuredImageId : undefined

  return {
    id: docId,
    title: String((data.title ?? "") as string),
    slug: String((data.slug ?? "") as string),
    excerpt: String((data.excerpt ?? "") as string),
    content: includeContent ? String((data.content ?? "") as string) : "",
    category: String((data.category ?? "") as string),
    tags: Array.isArray(data.tags)
      ? data.tags.filter((tag): tag is string => typeof tag === "string" && Boolean(tag))
      : [],
    status: data.status === "published" || data.status === "scheduled" ? data.status : "draft",
    featuredImageId,
    featuredImageUrl: getFeaturedImageUrlFromPostData(data, featuredImageId),
    publishedDate: getDateInputValue(publishedAt),
    sourceSchemaJson: getJsonString(schema),
    faqSchemaJson: getJsonString(faqSchema),
    isProjectPost: data.projectPost === true,
    legacyDetailsLoaded: includeContent,
    seo: {
      focusKeyword: String((seoData.focusKeyword ?? "") as string),
      title: String((seoData.title ?? "") as string),
      description: String((seoData.description ?? "") as string),
      canonicalUrl: String((seoData.canonicalUrl ?? "") as string),
      robots: String((seoData.robots ?? "index,follow") as string),
      ogTitle: String((seoData.ogTitle ?? "") as string),
      ogDescription: String((seoData.ogDescription ?? "") as string),
      ogImage: String((seoData.ogImage ?? "") as string),
      facebookTitle: String((seoData.facebookTitle ?? "") as string),
      twitterTitle: String((seoData.twitterTitle ?? "") as string),
    },
    createdAt,
    updatedAt: data.updatedAt as PostTimestamp,
    publishedAt,
    sourceData: data,
  }
}

async function getCmsPostBySlug(slug: string): Promise<BlogPost | undefined> {
  const slugDocument = await getDoc(doc(db, "posts", slug))
  if (slugDocument.exists()) {
    return normalizePostFromDoc(slugDocument.id, slugDocument.data() as Record<string, unknown>)
  }

  const matchingPosts = await getDocs(query(
    collection(db, "posts"),
    where("slug", "==", slug),
    limit(1),
  ))
  const matchingDocument = matchingPosts.docs[0]
  return matchingDocument
    ? normalizePostFromDoc(matchingDocument.id, matchingDocument.data() as Record<string, unknown>)
    : undefined
}

function decodeHtmlEntities(value: string) {
  return value.replace(/&(?:amp|quot|lt|gt|#39);/g, (entity) => {
    const entities: Record<string, string> = {
      "&amp;": "&",
      "&quot;": "\"",
      "&lt;": "<",
      "&gt;": ">",
      "&#39;": "'",
    }
    return entities[entity] ?? entity
  })
}

function getMarkupAttribute(markup: string, name: string) {
  const match = markup.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))
  return match ? decodeHtmlEntities(match[1]) : ""
}

function getInlineImageBlocks(content: string): InlineImageBlock[] {
  const blocks: InlineImageBlock[] = []
  const figureRegex = /<figure\b[^>]*data-blog-image="([^"]+)"[^>]*>[\s\S]*?<\/figure>/gi

  for (const match of content.matchAll(figureRegex)) {
    const markup = match[0]
    const figureAttributes = markup.match(/^<figure\b([^>]*)>/i)?.[1] ?? ""
    const imageAttributes = markup.match(/<img\b([^>]*)>/i)?.[1] ?? ""
    const alignment = getMarkupAttribute(figureAttributes, "data-align")
    const width = Number(getMarkupAttribute(figureAttributes, "data-width"))

    blocks.push({
      id: match[1],
      mediaId: getMarkupAttribute(figureAttributes, "data-media-id"),
      src: getMarkupAttribute(imageAttributes, "src"),
      alt: getMarkupAttribute(figureAttributes, "data-alt"),
      caption: getMarkupAttribute(figureAttributes, "data-caption"),
      alignment: alignment === "left" || alignment === "right" ? alignment : "center",
      width: Number.isFinite(width) && width > 0 ? width : 100,
      markup,
    })
  }

  return blocks
}

function getContentMediaIds(content: string): string[] {
  const ids: string[] = []

  for (const match of content.matchAll(/\/api\/media\/([A-Za-z0-9-]+)/g)) {
    ids.push(match[1])
  }

  return ids
}

function escapeHtmlAttribute(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/'/g, "&#39;")
}

function makeInlineImageMarkup(
  media: MediaItem,
  options: { id: string; alt: string; caption: string; alignment: InlineImageAlignment; width: number },
) {
  const margin = options.alignment === "left"
    ? "1rem auto 1rem 0"
    : options.alignment === "right" ? "1rem 0 1rem auto" : "1rem auto"
  const alt = escapeHtmlAttribute(options.alt)
  const caption = escapeHtmlAttribute(options.caption)

  return `<figure data-blog-image="${options.id}" data-media-id="${media.id}" data-align="${options.alignment}" data-width="${options.width}" data-alt="${alt}" data-caption="${caption}" style="width:${options.width}%;margin:${margin};text-align:center;"><img src="/api/media/${encodeURIComponent(media.id)}" data-media-id="${media.id}" alt="${alt}" style="display:block;width:100%;height:auto;border-radius:12px;" />${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function formatHtmlContent(value: string) {
  const blockTags = new Set([
    "address", "article", "aside", "blockquote", "body", "caption", "dd", "details",
    "dialog", "div", "dl", "dt", "fieldset", "figcaption", "figure", "footer", "form",
    "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "li", "main", "nav", "ol",
    "p", "section", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "ul",
  ])
  const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"])
  const tokens = value.match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-z][^>]*>|[^<]+|</gi) ?? []
  const lines: string[] = []
  let depth = 0
  let currentLine = ""

  const flushLine = () => {
    const line = currentLine.trimEnd()
    if (line.trim()) lines.push(line)
    currentLine = ""
  }

  for (const token of tokens) {
    const tagMatch = token.match(/^<\s*(\/?)\s*([a-z][\w:-]*)\b[^>]*>$/i)
    if (!tagMatch) {
      if (!currentLine && !token.trim()) continue
      if (!currentLine) currentLine = "  ".repeat(depth)
      currentLine += token
      continue
    }

    const tagName = tagMatch[2].toLowerCase()
    if (!blockTags.has(tagName)) {
      if (!currentLine) currentLine = "  ".repeat(depth)
      currentLine += token
      continue
    }

    const isClosing = Boolean(tagMatch[1])
    if (isClosing) {
      flushLine()
      depth = Math.max(0, depth - 1)
      currentLine = `${"  ".repeat(depth)}${token}`
      flushLine()
      continue
    }

    flushLine()
    currentLine = `${"  ".repeat(depth)}${token}`
    flushLine()
    if (!voidTags.has(tagName) && !/\/\s*>$/.test(token)) depth += 1
  }

  flushLine()
  return lines.join("\n").trim()
}

function parseJsonObject(value: string, label: string): Record<string, unknown> | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    throw new Error(`صيغة ${label} غير صالحة`)
  }

  if (parsed === null) return null
  if (typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${label} يجب أن يكون كائن JSON`)
  }
  return parsed as Record<string, unknown>
}

function computeSeoScore(post: BlogPost) {
  const keyword = (post.seo.focusKeyword || post.seo.title || "").trim().toLowerCase()
  const contentText = `${post.title} ${post.excerpt} ${post.content}`.toLowerCase()
  const headingCount = (post.content.match(/<h[1-3][^>]*>/gi) ?? []).length
  const links = (post.content.match(/<a\s+/gi) ?? []).length
  const imageCount = (post.content.match(/<img\s+/gi) ?? []).length
  const wordCount = (post.content.replace(/<[^>]+>/g, " ").match(/\S+/g) ?? []).length

  let score = 0
  const issues: string[] = []
  const positives: string[] = []

  if (keyword && contentText.includes(keyword)) {
    score += 20
    positives.push("الكلمة المفتاحية موجودة داخل المحتوى")
  } else {
    issues.push("أضف الكلمة المفتاحية إلى عنوان المقال أو أول فقرة")
  }

  if (post.seo.title && post.seo.title.length >= 45 && post.seo.title.length <= 60) {
    score += 12
    positives.push("عنوان SEO مناسب في الطول")
  } else {
    issues.push("عدّل عنوان SEO ليكون واضحًا ومناسبًا لطول البحث")
  }

  if (post.seo.description && post.seo.description.length >= 120 && post.seo.description.length <= 160) {
    score += 12
    positives.push("الوصف التعريفي يفي بطول Meta Description")
  } else {
    issues.push("أضف وصفًا تعريفيا بين 120 و160 حرفًا")
  }

  if (post.slug.toLowerCase().includes(keyword) || !keyword) {
    score += 8
    positives.push("الرابط مناسب ومتوافق مع المحتوى")
  } else {
    issues.push("اجعل الرابط يعكس الكلمة الرئيسية")
  }

  if (post.content.trim().length > 700) {
    score += 12
    positives.push("المحتوى مناسب للطول ويغطي الموضوع")
  } else {
    issues.push("زِد المحتوى ليغطي الموضوع بشكل أوسع")
  }

  if (headingCount >= 2) {
    score += 10
    positives.push("تنظيم عناوين H2/H3 واضح")
  } else {
    issues.push("قم بتنظيم العناوين الفرعية داخل المقال")
  }

  if (links > 0) {
    score += 8
    positives.push("يوجد روابط داخلية")
  } else {
    issues.push("أضف روابط داخلية إلى المقالات ذات الصلة")
  }

  if (post.featuredImageId) {
    score += 8
    positives.push("هناك صورة رئيسية مرتبطة بالمقال")
  } else {
    issues.push("أضف صورة رئيسية لتحسين السحب في البحث")
  }

  if (imageCount > 0) {
    score += 6
    positives.push("الصور داخل المحتوى موجودة")
  } else {
    issues.push("أضف صورًا داخل المحتوى مع Alt Text مناسب")
  }

  if (post.seo.canonicalUrl) {
    score += 4
    positives.push("Canonical URL محدد")
  } else {
    issues.push("أضف Canonical URL لتجنب التكرار")
  }

  if (wordCount >= 300) {
    score += 6
    positives.push("محتوى المقال غني ومفيد")
  } else {
    issues.push("أضف نصوصًا إضافية لتحسين الموضوعية")
  }

  const scoreValue = Math.min(100, Math.max(0, score))

  return {
    score: scoreValue,
    issues,
    positives,
  }
}

export function BlogAdminDashboard({ editorSlug }: { editorSlug?: string } = {}) {
  const router = useRouter()
  const isStandaloneEditor = editorSlug !== undefined
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [postsLoaded, setPostsLoaded] = useState(false)
  const [exportingBackup, setExportingBackup] = useState(false)
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [sessionError, setSessionError] = useState("")
  const [message, setMessage] = useState("")
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [legacyIndexItems, setLegacyIndexItems] = useState<LegacyBlogIndexItem[] | null>(null)
  const [postCursor, setPostCursor] = useState<string | null>(null)
  const [hasMorePosts, setHasMorePosts] = useState(true)
  const [postPage, setPostPage] = useState(1)
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([])
  const [mediaCursor, setMediaCursor] = useState<string | null>(null)
  const [hasMoreMedia, setHasMoreMedia] = useState(false)
  const [loadingMoreMedia, setLoadingMoreMedia] = useState(false)
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [tags, setTags] = useState<TagItem[]>([])
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    drafts: 0,
    scheduled: 0,
    categories: 0,
    media: 0,
  })
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | PostStatus>("all")
  const [updatingPostStatuses, setUpdatingPostStatuses] = useState<Record<string, boolean>>({})
  const [importingLegacyPosts, setImportingLegacyPosts] = useState(false)
  const [importProgress, setImportProgress] = useState<{ completed: number; total: number } | null>(null)
  const [inlineImagePanelOpen, setInlineImagePanelOpen] = useState(false)
  const [inlineImageId, setInlineImageId] = useState<string>()
  const [inlineMediaId, setInlineMediaId] = useState("")
  const [inlineAlt, setInlineAlt] = useState("")
  const [inlineCaption, setInlineCaption] = useState("")
  const [inlineAlignment, setInlineAlignment] = useState<InlineImageAlignment>("center")
  const [inlineWidth, setInlineWidth] = useState(100)
  const [editor, setEditor] = useState<BlogEditor>({
    ...emptyPost,
    id: undefined,
  })
  const isEditingPublishedPost = Boolean(editor.id) && editor.status === "published"
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null)
  const inlineImageUploadRef = useRef<HTMLInputElement>(null)
  const inlineSelectionRef = useRef({ start: 0, end: 0 })
  const initializedEditorRoute = useRef("")
  const mediaObjectUrls = useRef<string[]>([])

  useEffect(() => {
    return () => mediaObjectUrls.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const currentUserEmail = user?.email ?? ""

  const revalidatePublishedPosts = async (slugs: string | string[]) => {
    const currentUser = auth.currentUser
    if (!currentUser) throw new Error("Admin session is no longer available")

    const articleSlugs = Array.isArray(slugs) ? slugs : [slugs]
    const response = await fetch("/api/blog/revalidate", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await currentUser.getIdToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ slugs: articleSlugs }),
    })
    if (!response.ok) {
      throw new Error(`Blog cache revalidation failed: ${response.status}`)
    }
  }

  const reportRevalidationFailure = (error: unknown) => {
    console.error("Published blog cache revalidation error:", error)
    setSessionError("تم حفظ المقال، لكن تعذر تحديث كاش الموقع. تحقق من اتصال Firebase ثم أعد المحاولة.")
  }

  const handleExportPublishedPosts = async () => {
    if (!postsLoaded || exportingBackup) return

    setExportingBackup(true)
    setSessionError("")
    setMessage("")

    try {
      const firestorePosts: BlogPost[] = []
      let exportCursor: QueryDocumentSnapshot | undefined
      let hasMoreExportPosts = true
      while (hasMoreExportPosts) {
        const exportQuery = exportCursor
          ? query(collection(db, "posts"), orderBy(documentId()), startAfter(exportCursor), limit(POSTS_PER_PAGE))
          : query(collection(db, "posts"), orderBy(documentId()), limit(POSTS_PER_PAGE))
        const snapshot = await getDocs(exportQuery)
        firestorePosts.push(...snapshot.docs.map((item) =>
          normalizePostFromDoc(item.id, item.data() as Record<string, unknown>),
        ))
        exportCursor = snapshot.docs[snapshot.docs.length - 1]
        hasMoreExportPosts = snapshot.size === POSTS_PER_PAGE
      }
      const publishedCount = firestorePosts.filter((post) => post.status === "published").length
      const expectedCount = firestorePosts.length
      const slugs = new Set<string>()
      for (const post of firestorePosts) {
        if (!post.slug.trim()) throw new Error(`يوجد مقال منشور بلا Slug (المعرف ${post.id}).`)
        if (slugs.has(post.slug)) throw new Error(`يوجد Slug مكرر بين المقالات المنشورة: ${post.slug}`)
        slugs.add(post.slug)
      }

      const resolvedPosts = firestorePosts

      const mediaById = new Map(mediaItems.map((media) => [media.id, media]))
      let exportMediaCursor = mediaCursor
      let hasMoreExportMedia = hasMoreMedia
      while (hasMoreExportMedia && exportMediaCursor) {
        const mediaPage = await requestAdminLibrary(exportMediaCursor)
        mediaPage.media.forEach((media) => {
          mediaById.set(media.id, {
            ...media,
            data: mediaBytesFromBase64(media.dataBase64),
          })
        })
        exportMediaCursor = mediaPage.nextCursor
        hasMoreExportMedia = mediaPage.hasMore
      }
      const backupImages = new Map<string, {
        id: string
        mimeType: string
        fileName: string
        width: number
        height: number
        sizeBytes: number
        sha256: string
        dataBase64: string
        sourceUrl: string
      }>()
      const articleImages = new Map<string, Array<{ imageId: string; role: "featured" | "inline"; source: string }>>()

      const addImage = async (
        post: BlogPost,
        role: "featured" | "inline",
        source: string,
        mediaId?: string,
      ) => {
        if (!source && !mediaId) {
          throw new Error(`الصورة ${role === "featured" ? "الرئيسية" : "الداخلية"} مفقودة في المقال ${post.slug}.`)
        }
        if (/^blob:/i.test(source)) {
          throw new Error(`الصورة في المقال ${post.slug} تعتمد على رابط blob مؤقت ولا يمكن حفظها كنسخة احتياطية.`)
        }

        let resolvedMediaId = mediaId
        if (!resolvedMediaId) {
          const apiMediaMatch = source.match(/\/api\/media\/([^/?#]+)/)
          if (apiMediaMatch) {
            try {
              resolvedMediaId = decodeURIComponent(apiMediaMatch[1])
            } catch {
              throw new Error(`معرف صورة غير صالح في المقال ${post.slug}.`)
            }
          }
        }

        const sourceUrl = source ? new URL(source, window.location.origin).toString() : ""
        const imageId = resolvedMediaId ? `media:${resolvedMediaId}` : `url:${sourceUrl}`
        const existingReferences = articleImages.get(post.slug) ?? []
        if (!existingReferences.some((image) => image.imageId === imageId && image.role === role)) {
          existingReferences.push({ imageId, role, source: source || sourceUrl })
          articleImages.set(post.slug, existingReferences)
        }
        if (backupImages.has(imageId)) return

        const storedMedia = resolvedMediaId ? mediaById.get(resolvedMediaId) : undefined
        let bytes = storedMedia?.data
        let mimeType = storedMedia?.mimeType ?? ""
        let fileName = storedMedia?.fileName || sourceUrl.split("/").pop() || post.slug
        let width = storedMedia?.width ?? 0
        let height = storedMedia?.height ?? 0

        if (!bytes) {
          if (!sourceUrl) {
            throw new Error(`بيانات الصورة الثنائية ${resolvedMediaId} غير موجودة في مكتبة الصور للمقال ${post.slug}.`)
          }
          let response: Response
          try {
            response = await fetch(sourceUrl, { cache: "no-store" })
          } catch (error) {
            throw new Error(`تعذر تنزيل الصورة ${sourceUrl} للمقال ${post.slug}: ${error instanceof Error ? error.message : "خطأ شبكة"}`)
          }
          if (!response.ok) {
            throw new Error(`تعذر تنزيل الصورة ${sourceUrl} للمقال ${post.slug}: HTTP ${response.status}`)
          }
          mimeType = response.headers.get("content-type")?.split(";")[0].trim() ?? ""
          bytes = new Uint8Array(await response.arrayBuffer())
        }

        if (!bytes || !isValidImageBytes(bytes, mimeType)) {
          throw new Error(`بيانات الصورة ${sourceUrl || resolvedMediaId} للمقال ${post.slug} فارغة أو تالفة أو بصيغة غير مدعومة (${mimeType || "بلا MIME"}).`)
        }
        const digest = await crypto.subtle.digest("SHA-256", bytes)
        const sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
        backupImages.set(imageId, {
          id: imageId,
          mimeType,
          fileName,
          width,
          height,
          sizeBytes: bytes.byteLength,
          sha256,
          dataBase64: bytesToBase64(bytes),
          sourceUrl: sourceUrl || `/api/media/${encodeURIComponent(resolvedMediaId ?? "")}`,
        })
      }

      for (const post of resolvedPosts) {
        if (post.status === "published") {
          if (!post.content.trim()) throw new Error(`المحتوى الكامل غير موجود للمقال المنشور ${post.slug}.`)
          if (!post.publishedDate && !timestampToIso(post.publishedAt)) {
            throw new Error(`تاريخ النشر غير موجود للمقال ${post.slug}.`)
          }
        }
        if (post.featuredImageId || post.featuredImageUrl) {
          await addImage(post, "featured", post.featuredImageUrl, post.featuredImageId)
        }

        const imageTags = post.content.match(/<img\b[^>]*>/gi) ?? []
        for (const imageTag of imageTags) {
          const source = getMarkupAttribute(imageTag, "src")
          const mediaId = getMarkupAttribute(imageTag, "data-media-id") || undefined
          if (!source && !mediaId) {
            throw new Error(`وسم صورة بلا مصدر في محتوى المقال ${post.slug}.`)
          }
          await addImage(post, "inline", source, mediaId)
        }
      }

      if (resolvedPosts.length !== expectedCount) {
        throw new Error(`عدم تطابق عدد المقالات: المتوقع ${expectedCount}، والمجهز للتصدير ${resolvedPosts.length}.`)
      }
      for (const [slug, images] of articleImages) {
        if (images.some((image) => !backupImages.has(image.imageId))) {
          throw new Error(`تعذر التحقق من اكتمال صور المقال ${slug}.`)
        }
      }

      const backup = {
        format: "cuttinganddrillingexperts-blog-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        verification: {
          expectedFirestoreArticles: expectedCount,
          exportedArticles: resolvedPosts.length,
          publishedArticles: publishedCount,
          uniqueSlugs: slugs.size,
          uniqueImages: backupImages.size,
          complete: true,
        },
        articles: resolvedPosts.map((post) => ({
          id: post.id,
          slug: post.slug,
          title: post.title,
          content: post.content,
          excerpt: post.excerpt,
          status: post.status,
          isProjectPost: post.isProjectPost,
          featuredImageId: post.featuredImageId ?? null,
          featuredImageUrl: post.featuredImageUrl,
          images: articleImages.get(post.slug) ?? [],
          createdAt: timestampToIso(post.createdAt),
          updatedAt: timestampToIso(post.updatedAt),
          publishedAt: timestampToIso(post.publishedAt) ?? post.publishedDate ?? null,
          category: post.category,
          tags: post.tags,
          seo: post.seo,
          schema: parseJsonObject(post.sourceSchemaJson, "بيانات Schema"),
          faqSchema: parseJsonObject(post.faqSchemaJson, "بيانات FAQ Schema"),
          schemaJson: post.sourceSchemaJson,
          faqSchemaJson: post.faqSchemaJson,
          sourceData: serializeBackupValue(post.sourceData ?? null),
        })),
        images: [...backupImages.values()],
      }
      const json = JSON.stringify(backup)
      const file = new Blob([json], { type: "application/json;charset=utf-8" })
      const downloadUrl = URL.createObjectURL(file)
      const link = document.createElement("a")
      link.href = downloadUrl
      link.download = `blog-posts-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000)

      setMessage(
        `اكتمل تصدير ${resolvedPosts.length} سجلًا من Firestore (منها ${publishedCount} منشورًا)، و${backupImages.size} صورة سليمة. الحجم ${new Intl.NumberFormat("ar-SA").format(file.size)} بايت.`,
      )
    } catch (error) {
      console.error("Complete published blog backup export failed:", error)
      setSessionError(
        error instanceof Error
          ? `فشل التصدير؛ لم تُنشأ نسخة كاملة: ${error.message}`
          : "فشل التصدير؛ لم تُنشأ نسخة كاملة بسبب خطأ غير معروف.",
      )
    } finally {
      setExportingBackup(false)
    }
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUser(null)
        setLoading(false)
        return
      }

      try {
        const token = await currentUser.getIdTokenResult(true)
        if (token.claims.admin !== true) {
          await signOut(auth)
          setSessionError("هذا الحساب لا يملك صلاحية الدخول إلى لوحة المدونة")
          setUser(null)
          setLoading(false)
          return
        }

        setUser(currentUser)
        setSessionError("")
      } catch {
        setSessionError("تعذر التحقق من صلاحيات الحساب")
      } finally {
        setLoading(false)
      }
    })

    return () => unsub()
  }, [])

  const loadData = async (
    includeLibrary = true,
    cursor?: string | null,
    append = false,
  ) => {
    setPostsLoaded(false)
    if (!append) {
      setPostPage(1)
      setPostCursor(null)
    }

    const currentUser = auth.currentUser
    const postsPagePromise = isStandaloneEditor
      ? Promise.resolve(null)
      : (async () => {
          if (!currentUser) throw new Error("Admin session is no longer available")
          const searchParams = new URLSearchParams()
          if (cursor) searchParams.set("cursor", cursor)
          const response = await fetch(`/api/blog/admin-posts?${searchParams.toString()}`, {
            headers: { Authorization: `Bearer ${await currentUser.getIdToken()}` },
            cache: "no-store",
          })
          if (!response.ok) throw new Error(`Unable to load blog posts: ${response.status}`)
          return await response.json() as AdminPostPage
        })()
    const legacyIndexPromise = legacyIndexItems
      ? Promise.resolve(legacyIndexItems)
      : fetch("/api/blog/legacy-posts").then(async (response) => {
          if (!response.ok) {
            throw new Error(`Unable to load project blog posts: ${response.status}`)
          }
          return await response.json() as LegacyBlogIndexItem[]
        })
    const shouldLoadReferences = !cachedBlogReferences || cachedBlogReferences.expiresAt <= Date.now()
    if (cachedBlogReferences && !shouldLoadReferences) {
      setCategories(cachedBlogReferences.categories)
      setTags(cachedBlogReferences.tags)
    }
    const libraryPromise = includeLibrary
      ? requestAdminLibrary(null, shouldLoadReferences).then(
          (value) => ({ ok: true as const, value }),
          (error: unknown) => ({ ok: false as const, error }),
        )
      : Promise.resolve({ ok: true as const, value: null })
    const [postsPageResult, legacyIndexResult] = await Promise.allSettled([
      postsPagePromise,
      legacyIndexPromise,
    ])
    if (postsPageResult.status === "rejected") throw postsPageResult.reason

    const postsPage = postsPageResult.value
    if (postsPage?.stats) setStats(postsPage.stats)
    const legacyIndex = legacyIndexResult.status === "fulfilled"
      ? legacyIndexResult.value
      : legacyIndexItems ?? []
    if (legacyIndexResult.status === "fulfilled") setLegacyIndexItems(legacyIndex)
    else console.error("Project blog index load error:", legacyIndexResult.reason)

    setPostCursor(postsPage?.nextCursor ?? null)
    setHasMorePosts(postsPage?.hasMore ?? false)

    const cmsPostsBySlug = new Map<string, BlogPost>()
    if (append) {
      posts
        .filter((post) => post.sourceData !== undefined)
        .forEach((post) => cmsPostsBySlug.set(post.slug, post))
    }
    (postsPage?.posts ?? [])
      .map((item) => normalizePostFromDoc(item.id, item, false))
      .forEach((post) => cmsPostsBySlug.set(post.slug, post))
    const legacyPosts = legacyIndex.map((post) => {
      const legacyPost = getLegacyPost(post)
      const cmsPost = cmsPostsBySlug.get(post.slug)
      if (!cmsPost) return legacyPost
      cmsPostsBySlug.delete(post.slug)
      return mergeLegacyPost(legacyPost, cmsPost)
    })
    const nextPosts = [...legacyPosts, ...cmsPostsBySlug.values()].sort((a, b) => {
      const timeA = a.publishedDate ? Date.parse(a.publishedDate) : 0
      const timeB = b.publishedDate ? Date.parse(b.publishedDate) : 0
      return timeB - timeA ||
        (getTimestampValue(b.updatedAt) || getTimestampValue(b.createdAt)) -
        (getTimestampValue(a.updatedAt) || getTimestampValue(a.createdAt))
    })

    setPosts(nextPosts)
    setPostsLoaded(true)
    const loadWarnings = legacyIndexResult.status === "rejected"
      ? ["تعذر تحميل بعض مقالات المشروع القديمة؛ تم عرض المقالات المحفوظة في Firebase."]
      : []
    const libraryResult = await libraryPromise
    if (!libraryResult.ok) {
      console.error("Blog dashboard library load error:", libraryResult.error)
      loadWarnings.push(getAdminLoadError(
        libraryResult.error,
        "تم تحميل المقالات، لكن تعذر تحميل مكتبة الصور والتصنيفات",
      ))
    } else if (libraryResult.value) {
      mediaObjectUrls.current.forEach((url) => URL.revokeObjectURL(url))
      mediaObjectUrls.current = []
      const nextMedia = libraryResult.value.media.map(mediaItemFromApi)
      mediaObjectUrls.current.push(
        ...nextMedia.flatMap((item) => item.url ? [item.url] : []),
      )
      setMediaItems(nextMedia)
      setMediaCursor(libraryResult.value.nextCursor)
      setHasMoreMedia(libraryResult.value.hasMore)
      if (shouldLoadReferences) {
        cacheBlogReferences(libraryResult.value.categories, libraryResult.value.tags)
        setCategories(libraryResult.value.categories)
        setTags(libraryResult.value.tags)
      }
    }
    setSessionError(loadWarnings.join(" "))
  }

  const loadMoreMedia = async () => {
    if (!mediaCursor || !hasMoreMedia || loadingMoreMedia) return
    setLoadingMoreMedia(true)
    try {
      const libraryPage = await requestAdminLibrary(mediaCursor)
      const nextMedia = libraryPage.media.map(mediaItemFromApi)
      mediaObjectUrls.current.push(
        ...nextMedia.flatMap((item) => item.url ? [item.url] : []),
      )
      setMediaItems((current) => [...current, ...nextMedia])
      setMediaCursor(libraryPage.nextCursor)
      setHasMoreMedia(libraryPage.hasMore)
    } catch (error) {
      console.error("Next media page load error:", error)
      setSessionError(getAdminLoadError(error, "تعذر تحميل المزيد من الصور"))
    } finally {
      setLoadingMoreMedia(false)
    }
  }

  useEffect(() => {
    if (user) {
      void loadData().catch((error) => {
        console.error("Blog dashboard load error:", error)
        setSessionError(getAdminLoadError(
          error,
          "تعذر تحميل بيانات لوحة المدونة، تحقق من اتصال Firebase وصلاحيات المدير",
        ))
      })
    }
    // Load once per authenticated session; loadData intentionally captures the current page state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesSearch =
        !search ||
        post.title.toLowerCase().includes(search.toLowerCase()) ||
        post.slug.toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === "all" || post.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [posts, search, statusFilter])
  const totalPostPages = Math.max(1, Math.ceil(filteredPosts.length / POSTS_PER_PAGE))
  const visiblePosts = filteredPosts.slice((postPage - 1) * POSTS_PER_PAGE, postPage * POSTS_PER_PAGE)
  const hasNextPostPage = postPage < totalPostPages || hasMorePosts

  const handleNextPostPage = async () => {
    if (!postsLoaded || !hasNextPostPage) return

    if (hasMorePosts && postCursor) {
      try {
        await loadData(false, postCursor, true)
      } catch (error) {
        console.error("Next blog admin page load error:", error)
        setSessionError("تعذر تحميل الصفحة التالية من المقالات")
        setPostsLoaded(true)
        return
      }
    }

    setPostPage((current) => current + 1)
  }

  const missingLegacyPosts = useMemo(() => {
    const uniquePosts = new Map<string, BlogPost>()
    posts.forEach((post) => {
      if (post.isProjectPost && post.id.startsWith("project:") && post.slug) {
        uniquePosts.set(post.slug, post)
      }
    })
    return [...uniquePosts.values()]
  }, [posts])

  const seoSummary = useMemo(() => {
    if (!editor.id && !editor.title) {
      return { score: 0, issues: ["اكتب مقالًا جديدًا لعرض التقييم SEO"], positives: [] }
    }
    return computeSeoScore(editor as BlogPost)
  }, [editor])
  const inlineImages = useMemo(() => getInlineImageBlocks(editor.content), [editor.content])

  const login = async (event: React.FormEvent) => {
    event.preventDefault()
    setSessionError("")

    if (!hasFirebaseWebConfig) {
      setSessionError("إعدادات Firebase للمشروع غير موجودة في .env.local")
      return
    }

    try {
      const credential = await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword)
      const token = await credential.user.getIdTokenResult(true)
      if (token.claims.admin !== true) {
        await signOut(auth)
        setSessionError("الحساب مسجل لكن لا يملك صلاحية المدير")
        return
      }
      setUser(credential.user)
      setMessage("تم تسجيل الدخول بنجاح")
    } catch (error) {
      const code = error instanceof Error && "code" in error ? String((error as { code?: string }).code) : ""
      const messages: Record<string, string> = {
        "auth/user-not-found": "الحساب غير موجود في مشروع Firebase الحالي",
        "auth/wrong-password": "كلمة المرور غير صحيحة",
        "auth/invalid-credential": "بيانات الدخول غير صحيحة",
      }
      setSessionError(messages[code] ?? "تعذر تسجيل الدخول، تحقق من بيانات الحساب")
    }
  }

  const handleSelectPost = useCallback(async (post: BlogPost) => {
    try {
      if (!post.legacyDetailsLoaded) {
        const storedPost = post.sourceData
          ? await getCmsPostBySlug(post.slug)
          : posts.find((item) => item.slug === post.slug && item.sourceData !== undefined)
            ?? await getCmsPostBySlug(post.slug)
        let selectedPost = storedPost

        if (post.isProjectPost) {
          const response = await fetch(`/api/blog/legacy-posts/${encodeURIComponent(post.slug)}`)
          if (!response.ok) {
            throw new Error(`Unable to load original article: ${response.status}`)
          }
          const article = await response.json() as LegacyBlogArticle
          const legacyPost = getLegacyPost(article, article)
          selectedPost = storedPost ? mergeLegacyPost(legacyPost, storedPost) : legacyPost
        }

        if (!selectedPost) throw new Error(`Unable to load blog post ${post.slug}`)
        setPosts((current) => [
          ...current.filter((item) => item.slug !== selectedPost.slug),
          selectedPost,
        ])
        setEditor({ ...selectedPost, id: selectedPost.id })
        setMessage(`تم تحميل المقال الأصلي كاملًا: ${post.title}`)
        return
      }

      setEditor({ ...post, id: post.id })
      setMessage(`تم اختيار المقال: ${post.title}`)
    } catch (error) {
      console.error("Legacy blog post load error:", error)
      setSessionError("تعذر تحميل المحتوى الأصلي للمقال، حاول مرة أخرى")
    }
  }, [posts])

  const handleCreateNew = () => {
    router.push("/blog-admin/editor/new")
  }

  const handleImportMissingLegacyPosts = async () => {
    if (!user || importingLegacyPosts || missingLegacyPosts.length === 0) return

    const confirmed = window.confirm(
      `سيتم استيراد ${missingLegacyPosts.length} مقالًا أصليًا غير موجود في Firebase. المقالات الموجودة لن يتم استبدالها. هل تريد المتابعة؟`,
    )
    if (!confirmed) return

    setImportingLegacyPosts(true)
    setImportProgress({ completed: 0, total: missingLegacyPosts.length })
    setSessionError("")
    setMessage("")

    try {
      const existingSlugs = new Set<string>()
      for (let offset = 0; offset < missingLegacyPosts.length; offset += 30) {
        const slugBatch = missingLegacyPosts
          .slice(offset, offset + 30)
          .map((post) => post.slug)
        const currentPosts = await getDocs(query(
          collection(db, "posts"),
          where("slug", "in", slugBatch),
        ))
        currentPosts.docs.forEach((item) => {
          const slug = item.data().slug
          if (typeof slug === "string" && slug.trim()) existingSlugs.add(slug.trim())
        })
      }
      const candidates = missingLegacyPosts.filter((post) => !existingSlugs.has(post.slug))

      if (candidates.length === 0) {
        await loadData(false)
        setMessage("لا توجد مقالات ناقصة؛ المقالات الموجودة لم يتم تغييرها.")
        return
      }

      let nextIndex = 0
      let imported = 0
      let skipped = 0
      let completed = 0
      const failures: string[] = []
      const importedSlugs: string[] = []

      const importOne = async (post: BlogPost) => {
        try {
          if (post.slug.includes("/")) {
            throw new Error("رابط المقال غير صالح")
          }

          const response = await fetch(`/api/blog/legacy-posts/${encodeURIComponent(post.slug)}`)
          if (!response.ok) {
            throw new Error(`تعذر تحميل المقال (${response.status})`)
          }

          const article = await response.json() as LegacyBlogArticle
          if (article.slug !== post.slug || !article.title.trim() || !article.contentAr.trim()) {
            throw new Error("بيانات المقال غير مكتملة")
          }

          const legacyPost = getLegacyPost(article, article)
          const schema = parseJsonObject(legacyPost.sourceSchemaJson, "بيانات Schema")
          const faqSchema = parseJsonObject(legacyPost.faqSchemaJson, "بيانات FAQ Schema")
          const updatedAt = new Date()
          const publishedAt = dateInputToTimestamp(legacyPost.publishedDate) ?? updatedAt
          const postRef = doc(db, "posts", `legacy-import-${post.slug}`)
          const created = await runTransaction(db, async (transaction) => {
            const existing = await transaction.get(postRef)
            if (existing.exists()) return false

            transaction.set(postRef, {
              title: legacyPost.title,
              slug: legacyPost.slug,
              excerpt: legacyPost.excerpt,
              content: legacyPost.content,
              category: legacyPost.category,
              tags: legacyPost.tags,
              status: "published",
              featuredImageId: "",
              featuredImageUrl: legacyPost.featuredImageUrl,
              inlineImageIds: [],
              projectPost: true,
              schema,
              faqSchema,
              seo: { ...defaultSeo, ...legacyPost.seo },
              updatedAt,
              publishedAt,
              createdAt: legacyPost.createdAt ?? publishedAt,
              author: currentUserEmail,
            })
            return true
          })

          if (created) {
            imported += 1
            importedSlugs.push(post.slug)
          }
          else skipped += 1
        } catch (error) {
          console.error(`Legacy blog import failed for ${post.slug}:`, error)
          failures.push(post.slug)
        } finally {
          completed += 1
          setImportProgress({ completed, total: candidates.length })
        }
      }

      const workerCount = Math.min(4, candidates.length)
      await Promise.all(Array.from({ length: workerCount }, async () => {
        while (nextIndex < candidates.length) {
          const post = candidates[nextIndex]
          nextIndex += 1
          await importOne(post)
        }
      }))

      if (imported > 0) {
        try {
          await revalidatePublishedPosts(importedSlugs)
        } catch (error) {
          reportRevalidationFailure(error)
        }
      }

      await loadData(false)
      setMessage(
        `اكتمل الاستيراد: ${imported} مقالًا جديدًا، وتم تجاوز ${skipped} موجودًا بالفعل.`,
      )
      if (failures.length > 0) {
        setSessionError(
          `تعذر استيراد ${failures.length} مقالًا: ${failures.slice(0, 5).join("، ")}${failures.length > 5 ? "، ..." : ""}`,
        )
      }
    } catch (error) {
      console.error("Legacy blog bulk import error:", error)
      setSessionError(
        error instanceof Error
          ? `تعذر استيراد المقالات الناقصة: ${error.message}`
          : "تعذر استيراد المقالات الناقصة، تحقق من اتصال Firebase وصلاحيات المدير",
      )
    } finally {
      setImportingLegacyPosts(false)
      setImportProgress(null)
    }
  }

  const handleUpdatePostStatus = async (post: BlogPost, status: PostStatus) => {
    if (post.status === status || updatingPostStatuses[post.id]) return

    setUpdatingPostStatuses((current) => ({ ...current, [post.id]: true }))
    try {
      const updatedAt = new Date()
      const publishedAt = status === "published"
        ? post.status === "published" ? post.publishedAt ?? updatedAt : updatedAt
        : status === "scheduled" ? post.publishedAt ?? null : null
      const cmsPost = posts.find((item) => item.slug === post.slug && item.sourceData !== undefined)
        ?? await getCmsPostBySlug(post.slug)

      if (cmsPost) {
        await updateDoc(doc(db, "posts", cmsPost.id), { status, publishedAt, updatedAt })
      } else {
        const response = await fetch(`/api/blog/legacy-posts/${encodeURIComponent(post.slug)}`)
        if (!response.ok) {
          throw new Error(`Unable to load original article: ${response.status}`)
        }
        const article = await response.json() as LegacyBlogArticle
        const legacyPost = getLegacyPost(article, article)
        const schema = parseJsonObject(legacyPost.sourceSchemaJson, "بيانات Schema")
        const faqSchema = parseJsonObject(legacyPost.faqSchemaJson, "بيانات FAQ Schema")

        await setDoc(doc(db, "posts", post.slug), {
          title: legacyPost.title,
          slug: legacyPost.slug,
          excerpt: legacyPost.excerpt,
          content: legacyPost.content,
          category: legacyPost.category,
          tags: legacyPost.tags,
          status,
          featuredImageId: "",
          featuredImageUrl: legacyPost.featuredImageUrl,
          inlineImageIds: [],
          projectPost: true,
          schema,
          faqSchema,
          seo: { ...defaultSeo, ...legacyPost.seo },
          updatedAt,
          publishedAt,
          createdAt: legacyPost.createdAt ?? updatedAt,
          author: currentUserEmail,
        })
      }

      setMessage(status === "published"
        ? "تم نشر المقال"
        : status === "draft" ? "تم تحويل المقال إلى مسودة وإلغاء نشره" : "تم تحديث حالة المقال إلى مجدول")
      const savedId = cmsPost?.id ?? post.slug
      setPosts((current) => current.map((item) => item.slug === post.slug
        ? {
            ...item,
            id: savedId,
            status,
            publishedAt,
            updatedAt,
            sourceData: {
              ...(item.sourceData ?? {}),
              status,
              publishedAt,
              updatedAt,
              slug: post.slug,
            },
          }
        : item))
      setSessionError("")
      try {
        await revalidatePublishedPosts(post.slug)
      } catch (error) {
        reportRevalidationFailure(error)
      }
    } catch (error) {
      console.error("Blog post status update error:", error)
      setSessionError("تعذر تحديث حالة المقال، تحقق من الاتصال وصلاحيات المدير")
    } finally {
      setUpdatingPostStatuses((current) => {
        const next = { ...current }
        delete next[post.id]
        return next
      })
    }
  }

  useEffect(() => {
    if (!isStandaloneEditor || !user || !editorSlug || initializedEditorRoute.current === editorSlug) return

    if (editorSlug === "new") {
      initializedEditorRoute.current = editorSlug
      setEditor({ ...emptyPost, id: undefined, seo: { ...defaultSeo } })
      setInlineImagePanelOpen(false)
      setInlineImageId(undefined)
      setMessage("تم تجهيز نموذج مقال جديد")
      return
    }

    let normalizedSlug = editorSlug
    try {
      normalizedSlug = decodeURIComponent(editorSlug)
    } catch {
      setSessionError("رابط المقال غير صالح")
      return
    }

    initializedEditorRoute.current = editorSlug
    let cancelled = false
    const loadEditorPost = async () => {
      try {
        let post = await getCmsPostBySlug(normalizedSlug)
        if (!post) {
          const response = await fetch(`/api/blog/legacy-posts/${encodeURIComponent(normalizedSlug)}`)
          if (response.status === 404) {
            setSessionError("لم يتم العثور على المقال المطلوب في لوحة المدونة")
            return
          }
          if (!response.ok) {
            throw new Error(`Unable to load original article: ${response.status}`)
          }
          const article = await response.json() as LegacyBlogArticle
          post = getLegacyPost(article, article)
        }

        if (cancelled) return
        setEditor({ ...post, id: post.id })
        setMessage(`تم اختيار المقال: ${post.title}`)
      } catch (error) {
        console.error("Blog editor post load error:", error)
        if (!cancelled) {
          initializedEditorRoute.current = ""
          setSessionError("تعذر تحميل المقال، تحقق من الاتصال وحاول مرة أخرى")
        }
      }
    }

    void loadEditorPost()
    return () => {
      cancelled = true
      if (initializedEditorRoute.current === editorSlug) {
        initializedEditorRoute.current = ""
      }
    }
  }, [editorSlug, isStandaloneEditor, user])

  const captureInlineImageSelection = () => {
    const textarea = contentTextareaRef.current
    inlineSelectionRef.current = {
      start: textarea?.selectionStart ?? editor.content.length,
      end: textarea?.selectionEnd ?? editor.content.length,
    }
  }

  const openInlineImagePicker = () => {
    captureInlineImageSelection()
    setInlineImageId(undefined)
    setInlineMediaId("")
    setInlineAlt("")
    setInlineCaption("")
    setInlineAlignment("center")
    setInlineWidth(100)
    setInlineImagePanelOpen(true)
  }

  const handleContentPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedContent = event.clipboardData.getData("text/plain")
    if (!/<\/?[a-z][^>]*>/i.test(pastedContent)) return

    event.preventDefault()
    const textarea = event.currentTarget
    const formattedContent = formatHtmlContent(pastedContent)
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const nextContent = `${editor.content.slice(0, start)}${formattedContent}${editor.content.slice(end)}`

    setEditor((current) => ({ ...current, content: nextContent }))
    window.requestAnimationFrame(() => {
      textarea.focus()
      const cursor = start + formattedContent.length
      textarea.setSelectionRange(cursor, cursor)
    })
    setMessage("تم لصق HTML بتنسيق واضح")
    setSessionError("")
  }

  const formatEditorHtml = () => {
    const formattedContent = formatHtmlContent(editor.content)
    setEditor((current) => ({ ...current, content: formattedContent }))
    setMessage("تم تنسيق محتوى HTML")
    setSessionError("")
  }

  const openInlineImageEditor = (image: InlineImageBlock) => {
    setInlineImageId(image.id)
    setInlineMediaId(image.mediaId)
    setInlineAlt(image.alt)
    setInlineCaption(image.caption)
    setInlineAlignment(image.alignment)
    setInlineWidth(image.width)
    setInlineImagePanelOpen(true)
  }

  const saveInlineImage = () => {
    const media = mediaItems.find((item) => item.id === inlineMediaId)
    if (!media) {
      setSessionError("اختر صورة من المكتبة أو ارفع صورة جديدة أولًا")
      return
    }

    const blockId = inlineImageId ?? crypto.randomUUID()
    const markup = makeInlineImageMarkup(media, {
      id: blockId,
      alt: inlineAlt,
      caption: inlineCaption,
      alignment: inlineAlignment,
      width: inlineWidth,
    })

    if (inlineImageId) {
      const blockRegex = new RegExp(
        `<figure\\b(?=[^>]*\\bdata-blog-image="${escapeRegExp(inlineImageId)}")[^>]*>[\\s\\S]*?<\\/figure>`,
        "i",
      )
      if (!blockRegex.test(editor.content)) {
        setSessionError("تعذر العثور على الصورة داخل المحتوى")
        return
      }
      setEditor((current) => ({ ...current, content: current.content.replace(blockRegex, markup) }))
    } else {
      const { start, end } = inlineSelectionRef.current
      const insertionIndex = Math.min(start, editor.content.length)
      const selectionEnd = Math.min(Math.max(end, insertionIndex), editor.content.length)
      const before = editor.content.slice(0, insertionIndex)
      const after = editor.content.slice(selectionEnd)
      const prefix = before && !before.endsWith("\n") ? "\n" : ""
      const suffix = after && !after.startsWith("\n") ? "\n" : ""
      const nextContent = `${before}${prefix}${markup}${suffix}${after}`
      const nextCursor = before.length + prefix.length + markup.length
      setEditor((current) => ({ ...current, content: nextContent }))
      window.requestAnimationFrame(() => {
        contentTextareaRef.current?.focus()
        contentTextareaRef.current?.setSelectionRange(nextCursor, nextCursor)
      })
    }

    setInlineImagePanelOpen(false)
    setInlineImageId(undefined)
    setSessionError("")
    setMessage(inlineImageId ? "تم تحديث الصورة داخل المقال" : "تم إدراج الصورة في موضع المؤشر")
  }

  const removeInlineImage = (image: InlineImageBlock) => {
    const blockRegex = new RegExp(
      `<figure\\b(?=[^>]*\\bdata-blog-image="${escapeRegExp(image.id)}")[^>]*>[\\s\\S]*?<\\/figure>`,
      "i",
    )
    setEditor((current) => ({ ...current, content: current.content.replace(blockRegex, "") }))
    setInlineImagePanelOpen(false)
    setInlineImageId(undefined)
    setSessionError("")
    setMessage("تم حذف الصورة المحددة من المحتوى فقط")
  }

  const handleSave = async (status: PostStatus = editor.status) => {
    if (!user) return

    const title = editor.title.trim()
    if (!title) {
      setSessionError("العنوان مطلوب قبل الحفظ")
      return
    }

    const slug = (editor.slug || slugify(title)).trim() || slugify(title)
    const firestoreId = editor.id && !editor.id.startsWith("project:") ? editor.id : undefined
    if (editor.isProjectPost && slug !== editor.slug) {
      setSessionError("لا يمكن تغيير رابط المقال اليدوي حتى لا يختفي الرابط الأصلي أو يتكرر المقال")
      return
    }
    const localDuplicate = posts.some((post) =>
      post.slug === slug &&
      post.id !== editor.id &&
      !(editor.isProjectPost && post.isProjectPost),
    )
    if (localDuplicate) {
      setSessionError("اسم الرابط مستخدم بالفعل، اختر رابطًا آخر")
      return
    }
    if (!firestoreId || slug !== editor.slug) {
      try {
        const duplicatePosts = await getDocs(query(
          collection(db, "posts"),
          where("slug", "==", slug),
          limit(1),
        ))
        if (!duplicatePosts.empty) {
          setSessionError("اسم الرابط مستخدم بالفعل، اختر رابطًا آخر")
          return
        }
      } catch (error) {
        console.error("Blog post slug check failed:", error)
        setSessionError("تعذر التحقق من اسم الرابط، حاول مرة أخرى")
        return
      }
    }

    let sourceSchema: Record<string, unknown> | null
    let faqSchema: Record<string, unknown> | null
    try {
      sourceSchema = parseJsonObject(editor.sourceSchemaJson, "بيانات Schema")
      faqSchema = parseJsonObject(editor.faqSchemaJson, "بيانات FAQ Schema")
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : "بيانات SEO غير صالحة")
      return
    }

    const payload = {
      title,
      slug,
      excerpt: editor.excerpt,
      content: editor.content,
      category: editor.category,
      tags: editor.tags,
      status,
      featuredImageId: editor.featuredImageId ?? "",
      featuredImageUrl: editor.featuredImageId ? "" : editor.featuredImageUrl,
      inlineImageIds: [...new Set([
        ...inlineImages.map((image) => image.mediaId),
        ...getContentMediaIds(editor.content),
      ].filter(Boolean))],
      projectPost: editor.isProjectPost,
      schema: sourceSchema,
      faqSchema,
      seo: {
        ...defaultSeo,
        ...editor.seo,
        focusKeyword: editor.seo.focusKeyword || "",
        title: editor.seo.title || title,
        description: editor.seo.description || editor.excerpt || "",
        canonicalUrl: editor.seo.canonicalUrl || `${window.location.origin}/blog/${slug}`,
        ogTitle: editor.seo.ogTitle || title,
        ogDescription: editor.seo.ogDescription || editor.excerpt || "",
        twitterTitle: editor.seo.twitterTitle || title,
      },
      updatedAt: new Date(),
      publishedAt: status === "published"
        ? editor.status === "published" &&
          editor.publishedAt &&
          editor.publishedDate &&
          getDateInputValue(editor.publishedAt) !== editor.publishedDate
          ? dateInputToTimestamp(editor.publishedDate)
          : editor.publishedAt ?? new Date()
        : status === "scheduled" ? editor.publishedAt ?? null : null,
      createdAt: firestoreId ? editor.createdAt ?? new Date() : new Date(),
      author: currentUserEmail,
    }

    try {
      const savedId = firestoreId ?? slug
      if (firestoreId) {
        await updateDoc(doc(db, "posts", firestoreId), payload)
      } else {
        await setDoc(doc(db, "posts", savedId), payload)
      }
      const mediaIds = [
        ...payload.inlineImageIds,
        ...(editor.featuredImageId ? [editor.featuredImageId] : []),
      ]
      await Promise.all(
        [...new Set(mediaIds)].map((mediaId) =>
          updateDoc(doc(db, "mediaAssets", mediaId), { public: true }),
        ),
      )
      const savedPost: BlogPost = {
        ...editor,
        id: savedId,
        title,
        slug,
        status,
        publishedDate: getDateInputValue(payload.publishedAt),
        updatedAt: payload.updatedAt,
        createdAt: payload.createdAt,
        publishedAt: payload.publishedAt,
        sourceData: payload,
        legacyDetailsLoaded: true,
      }
      setPosts((current) => [...current.filter((post) => post.slug !== slug), savedPost]
        .sort((a, b) => Date.parse(b.publishedDate || "") - Date.parse(a.publishedDate || "")))
      setEditor((current) => ({
        ...current,
        id: savedId,
        status,
        publishedDate: getDateInputValue(payload.publishedAt),
        createdAt: payload.createdAt,
        updatedAt: payload.updatedAt,
        publishedAt: payload.publishedAt,
        legacyDetailsLoaded: true,
      }))
      setMessage(status === "published"
        ? isEditingPublishedPost ? "تم التعديل" : "تم نشر المقال بنجاح"
        : status === "draft" ? "تم حفظ المقال كمسودة وإلغاء نشره" : "تم حفظ المقال بنجاح")
      setSessionError("")
      try {
        await revalidatePublishedPosts(slug)
      } catch (error) {
        reportRevalidationFailure(error)
      }
      if (editorSlug === "new") {
        initializedEditorRoute.current = slug
        router.replace(`/blog-admin/editor/${encodeURIComponent(slug)}`)
      }
    } catch (error) {
      console.error(error)
      setSessionError("تعذر حفظ المقال، تأكد من صلاحيات المدير")
    }
  }

  const handleDelete = async (id: string) => {
    const deletedPost = posts.find((post) => post.id === id)
    if (deletedPost?.isProjectPost) {
      setSessionError("لا يمكن حذف مقال أصلي من ملفات المشروع أو نسخته الإدارية")
      return
    }
    if (!deletedPost) {
      setSessionError("تعذر العثور على المقال المطلوب")
      return
    }
    if (!window.confirm("هل تريد حذف هذا المقال؟")) return
    try {
      await deleteDoc(doc(db, "posts", id))
      setPosts((current) => current.filter((post) => post.id !== id))
      setMessage("تم حذف المقال")
      setEditor({ ...emptyPost, id: undefined, seo: { ...defaultSeo } })
      setSessionError("")
      try {
        await revalidatePublishedPosts(deletedPost.slug)
      } catch (error) {
        reportRevalidationFailure(error)
      }
    } catch (error) {
      console.error("Blog post delete error:", error)
      setSessionError("تعذر حذف المقال، تحقق من صلاحيات المدير")
    }
  }

  const handleCategorySubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const formData = new FormData(form)
    const name = String(formData.get("categoryName") || "").trim()
    if (!name) return

    const slug = slugify(name)
    if (!slug) {
      setSessionError("اسم التصنيف لا يحتوي على أحرف أو أرقام صالحة")
      return
    }
    try {
      await setDoc(doc(db, "categories", slug), {
        name,
        slug,
        description: String(formData.get("categoryDescription") || ""),
        createdAt: new Date(),
      })
      form.reset()
      invalidateBlogReferences()
      await loadData()
      setMessage("تم حفظ التصنيف")
      setSessionError("")
    } catch (error) {
      console.error("Category save error:", error)
      setSessionError("تعذر حفظ التصنيف، تحقق من اتصال Firebase وصلاحيات المدير")
    }
  }

  const handleTagSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const formData = new FormData(form)
    const name = String(formData.get("tagName") || "").trim()
    if (!name) return

    const slug = slugify(name)
    if (!slug) {
      setSessionError("اسم الوسم لا يحتوي على أحرف أو أرقام صالحة")
      return
    }
    try {
      await setDoc(doc(db, "tags", slug), { name, slug, createdAt: new Date() })
      form.reset()
      invalidateBlogReferences()
      await loadData()
      setMessage("تم حفظ الوسم")
      setSessionError("")
    } catch (error) {
      console.error("Tag save error:", error)
      setSessionError("تعذر حفظ الوسم، تحقق من اتصال Firebase وصلاحيات المدير")
    }
  }

  const handleDeleteCategory = async (id: string, slug: string) => {
    if (!window.confirm("هل تريد حذف التصنيف؟")) return
    try {
      await deleteDoc(doc(db, "categories", slug || id))
      invalidateBlogReferences()
      await loadData()
      setMessage("تم حذف التصنيف")
      setSessionError("")
    } catch (error) {
      console.error("Category delete error:", error)
      setSessionError("تعذر حذف التصنيف، تحقق من صلاحيات المدير")
    }
  }

  const handleDeleteTag = async (id: string, slug: string) => {
    if (!window.confirm("هل تريد حذف الوسم؟")) return
    try {
      await deleteDoc(doc(db, "tags", slug || id))
      invalidateBlogReferences()
      await loadData()
      setMessage("تم حذف الوسم")
      setSessionError("")
    } catch (error) {
      console.error("Tag delete error:", error)
      setSessionError("تعذر حذف الوسم، تحقق من صلاحيات المدير")
    }
  }

  const uploadMedia = async (
    event: React.ChangeEvent<HTMLInputElement>,
    mode: "library" | "featured" | "inline" | "inline-insert" = "library",
  ) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    let uploadSaved = false
    let uploadedMediaId = ""
    let uploadedMedia: MediaItem | undefined
    try {
      const allowedUploadMimeTypes = new Set([
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/avif",
      ])
      if (!allowedUploadMimeTypes.has(file.type)) {
        throw new Error("نوع الملف غير مدعوم، استخدم صورة بصيغة JPG أو PNG أو WebP")
      }

      if (file.size > 2 * 1024 * 1024) {
        throw new Error("حجم الصورة كبير جدًا، استخدم صورة أصغر من 2 ميجابايت")
      }

      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const url = URL.createObjectURL(file)
        const img = document.createElement("img")
        img.onload = () => {
          URL.revokeObjectURL(url)
          resolve(img)
        }
        img.onerror = () => {
          URL.revokeObjectURL(url)
          reject(new Error("فشل في قراءة الصورة"))
        }
        img.src = url
      })

      const { blob: webpBlob, canvas } = await convertImageToWebp(image)

      const bytes = new Uint8Array(await webpBlob.arrayBuffer())
      const mediaId = crypto.randomUUID()
      uploadedMediaId = mediaId
      uploadedMedia = {
        id: mediaId,
        fileName: file.name,
        mimeType: "image/webp",
        width: canvas.width,
        height: canvas.height,
        sizeBytes: webpBlob.size,
        url: `/api/media/${encodeURIComponent(mediaId)}`,
      }
      await setDoc(doc(db, "mediaAssets", mediaId), {
        id: mediaId,
        fileName: file.name,
        mimeType: "image/webp",
        width: canvas.width,
        height: canvas.height,
        sizeBytes: webpBlob.size,
        format: "webp",
        public: true,
        uploadedBy: currentUserEmail || "admin",
        createdAt: new Date(),
        data: Bytes.fromUint8Array(bytes),
      })

      uploadSaved = true
      setMessage(mode === "featured"
        ? "تم رفع الصورة الرئيسية وتحويلها إلى WebP"
        : mode === "inline" || mode === "inline-insert"
          ? "تم رفع الصورة الداخلية وتحويلها إلى WebP"
          : "تم رفع الصورة وتحويلها إلى WebP بنجاح")
      setSessionError("")
    } catch (error) {
      console.error(error)
      const code = error && typeof error === "object" && "code" in error
        ? String(error.code)
        : ""
      const message = error instanceof Error ? error.message : ""
      setSessionError(code.includes("permission-denied") || code.includes("unauthenticated")
        ? "ليس لديك صلاحية رفع الصور. سجّل خروجًا ودخولًا مرة أخرى وتأكد من أن الحساب مدير."
        : message && message !== "Failed to fetch"
          ? message
          : "تعذر رفع الملف، تأكد من أن الصورة صالحة ومناسبة للحجم")
    } finally {
      input.value = ""
    }

    if (uploadSaved) {
      if (mode === "featured") {
        setEditor((current) => ({ ...current, featuredImageId: uploadedMediaId, featuredImageUrl: "" }))
      } else if (mode === "inline") {
        setInlineMediaId(uploadedMediaId)
      } else if (mode === "inline-insert") {
        if (!uploadedMedia) {
          setSessionError("تم رفع الصورة، لكن تعذر إدراجها داخل المحتوى")
          return
        }
        const markup = makeInlineImageMarkup(uploadedMedia, {
          id: crypto.randomUUID(),
          alt: file.name.replace(/\.[^.]+$/, ""),
          caption: "",
          alignment: "center",
          width: 100,
        })
        const content = contentTextareaRef.current?.value ?? editor.content
        const { start, end } = inlineSelectionRef.current
        const insertionIndex = Math.min(start, content.length)
        const selectionEnd = Math.min(Math.max(end, insertionIndex), content.length)
        const before = content.slice(0, insertionIndex)
        const after = content.slice(selectionEnd)
        const prefix = before && !before.endsWith("\n") ? "\n" : ""
        const suffix = after && !after.startsWith("\n") ? "\n" : ""
        const nextContent = `${before}${prefix}${markup}${suffix}${after}`
        const nextCursor = before.length + prefix.length + markup.length

        setEditor((current) => ({ ...current, content: nextContent }))
        window.requestAnimationFrame(() => {
          contentTextareaRef.current?.focus()
          contentTextareaRef.current?.setSelectionRange(nextCursor, nextCursor)
        })
      }

      try {
        await loadData()
      } catch (error) {
        console.error("Media library refresh error:", error)
        setSessionError("تم رفع الصورة، لكن تعذر تحديث مكتبة الصور")
      }
    }
  }

  const handleDeleteMedia = async (assetId: string, isUsed: boolean) => {
    if (isUsed) {
      setSessionError("لا يمكن حذف صورة مستخدمة في مقال، أولاً استبدلها أو أزلها من المقال")
      return
    }

    if (!window.confirm("هل تريد حذف هذه الصورة؟")) return
    try {
      await deleteDoc(doc(db, "mediaAssets", assetId))
      setMessage("تم حذف الصورة")
      setSessionError("")
      await loadData()
    } catch (error) {
      console.error("Media delete error:", error)
      setSessionError("تعذر حذف الصورة، تحقق من صلاحيات المدير")
    }
  }

  const featuredImage = mediaItems.find((item) => item.id === editor.featuredImageId)
  const featuredImageUrl = featuredImage?.url ?? editor.featuredImageUrl
  const usedMediaIds = new Set(posts.flatMap((post) => [
    ...(post.featuredImageId ? [post.featuredImageId] : []),
    ...getInlineImageBlocks(post.content).map((image) => image.mediaId),
  ]))

  if (loading) {
    return <main className="container mx-auto px-4 py-32 text-center text-lg text-muted-foreground">جارٍ التحقق من صلاحيات لوحة المدونة...</main>
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12" dir="rtl">
        <form onSubmit={login} className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-primary">لوحة إدارة المدونة</p>
              <h1 className="text-2xl font-black">تسجيل الدخول</h1>
            </div>
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>

          <div className="space-y-4">
            <Input type="email" value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} placeholder="البريد الإلكتروني" required />
            <Input type="password" value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} placeholder="كلمة المرور" required />
            {sessionError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{sessionError}</p>}
            <Button type="submit" className="w-full">تسجيل الدخول باستخدام الحساب الحالي</Button>
          </div>
        </form>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-slate-900 dark:text-slate-100" dir="rtl">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-primary">لوحة CMS</p>
            <h1 className="text-3xl font-black">
              {isStandaloneEditor ? editor.title || "محرر المقال" : "إدارة المقالات وSEO"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isStandaloneEditor ? (
              <Button variant="outline" onClick={() => router.push("/blog-admin")}>
                <ArrowLeft className="h-4 w-4" /> العودة إلى المقالات
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={handleCreateNew}>مقال جديد</Button>
                <Button variant="outline" onClick={() => window.open("/admin/reviews", "_blank")}>لوحة التقييمات</Button>
              </>
            )}
            <Button variant="outline" onClick={() => router.push("/")}>زيارة الموقع</Button>
            <Button variant="destructive" onClick={() => signOut(auth)}><LogOut className="h-4 w-4" /> تسجيل الخروج</Button>
          </div>
        </header>

        {message && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
        {sessionError && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{sessionError}</div>}

        {!isStandaloneEditor && <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">إجمالي المقالات</span><LayoutDashboard className="h-4 w-4 text-primary" /></div>
            <p className="mt-3 text-3xl font-black">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">منشورة</span><CheckCircle2 className="h-4 w-4 text-emerald-600" /></div><p className="mt-3 text-3xl font-black">{stats.published}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">مسودات</span><FileText className="h-4 w-4 text-amber-500" /></div><p className="mt-3 text-3xl font-black">{stats.drafts}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">مجدولة</span><Sparkles className="h-4 w-4 text-sky-500" /></div><p className="mt-3 text-3xl font-black">{stats.scheduled}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">التصنيفات</span><Link2 className="h-4 w-4 text-violet-500" /></div><p className="mt-3 text-3xl font-black">{stats.categories}</p></div>
          <div className="rounded-2xl border border-border bg-card p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">الصور</span><ImageIcon className="h-4 w-4 text-pink-500" /></div><p className="mt-3 text-3xl font-black">{stats.media}</p></div>
        </section>}

        <section className={isStandaloneEditor
          ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"
          : "grid gap-6 xl:grid-cols-[1.3fr_0.7fr]"}>
          <div className="space-y-6">
            {!isStandaloneEditor && <div className="rounded-3xl border border-border bg-card p-4 shadow-sm">
              <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="relative w-full md:max-w-md">
                  <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(event) => { setSearch(event.target.value); setPostPage(1) }} placeholder="ابحث عن المقال بالعنوان أو الرابط" className="pr-10" />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                      onClick={() => void handleExportPublishedPosts()}
                      disabled={!postsLoaded || exportingBackup || stats.published === 0}
                    >
                      <Download className="h-4 w-4" />
                      {exportingBackup ? "جارٍ التحقق والتصدير..." : "تصدير نسخة احتياطية كاملة للمقالات"}
                    </Button>
                    <Button
                      variant="outline"
                    onClick={() => void handleImportMissingLegacyPosts()}
                    disabled={importingLegacyPosts || missingLegacyPosts.length === 0}
                  >
                    <Upload className="h-4 w-4" />
                    {importingLegacyPosts
                      ? `جارٍ الاستيراد ${importProgress?.completed ?? 0}/${importProgress?.total ?? 0}`
                      : `استيراد المقالات الناقصة (${missingLegacyPosts.length})`}
                  </Button>
                  <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as "all" | PostStatus); setPostPage(1) }} className="rounded-xl border border-input bg-background px-3 py-2 text-sm">
                    <option value="all">الكل</option>
                    <option value="draft">مسودات</option>
                    <option value="published">منشورة</option>
                    <option value="scheduled">مجدولة</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                {filteredPosts.length === 0 && <p className="text-sm text-muted-foreground">لا توجد مقالات تطابق الفلتر الحالي.</p>}
                {visiblePosts.map((post) => (
                  <div key={post.id} className="rounded-2xl border border-border bg-background p-3">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h3 className="font-bold text-foreground">{post.title.trim() || "مقال بدون عنوان"}</h3>
                        <p className="text-sm text-muted-foreground">/{post.slug || "slug"}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {post.id.startsWith("project:")
                            ? "مقال أصلي غير مستورد من ملفات المشروع"
                            : post.isProjectPost ? "مقال أصلي محفوظ في Firebase" : "مقال محفوظ في Firebase"}
                          {getPublishedDateTime(post) && (
                            <>
                              {" • "}
                              <PublicationTime date={getPublishedDateTime(post)} />
                            </>
                          )}
                          {post.category ? ` • ${post.category}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={post.status}
                          onChange={(event) => void handleUpdatePostStatus(post, event.target.value as PostStatus)}
                          disabled={Boolean(updatingPostStatuses[post.id])}
                          aria-label={`حالة المقال: ${post.title}`}
                          className={`rounded-full border-0 px-2 py-1 text-xs font-medium disabled:opacity-60 ${
                          post.status === "published"
                            ? "bg-emerald-100 text-emerald-800"
                            : post.status === "scheduled"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          <option value="published">منشور</option>
                          <option value="draft">مسودة</option>
                          <option value="scheduled">مجدول</option>
                        </select>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => router.push(`/blog-admin/editor/${encodeURIComponent(post.slug)}`)}
                        >
                          عرض وإدارة
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleDelete(post.id)} disabled={post.isProjectPost} aria-label="حذف المقال"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  disabled={postPage <= 1 || !postsLoaded}
                  onClick={() => setPostPage((current) => Math.max(1, current - 1))}
                >
                  السابق
                </Button>
                <span className="text-sm text-muted-foreground">
                  صفحة {postPage} من {Math.max(totalPostPages, postPage)}
                </span>
                <Button
                  variant="outline"
                  disabled={!hasNextPostPage || !postsLoaded}
                  onClick={() => void handleNextPostPage()}
                >
                  التالي
                </Button>
              </div>
            </div>}

            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-black">{editor.id ? "تعديل المقال" : "إضافة مقال جديد"}</h2>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => void handleSave("draft")}>حفظ مسودة</Button>
                  <Button onClick={() => void handleSave()}>
                    {editor.status === "published"
                      ? isEditingPublishedPost ? "حفظ التعديلات" : "نشر المقال"
                      : editor.status === "scheduled" ? "حفظ كمسودة مجدولة" : "حفظ مسودة"}
                  </Button>
                </div>
              </div>

              {editor.isProjectPost && (
                <p className="mb-4 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
                  هذا المقال محفوظ أصلًا في ملفات المشروع. حفظه كمسودة يخفيه من الموقع، وعند نشره تُحفظ تعديلاتك في Firestore ويظهر بالرابط نفسه دون تكرار.
                </p>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium">العنوان</label>
                  <Input
                    value={editor.title}
                    onChange={(event) => {
                      const title = event.target.value
                      setEditor((current) => ({
                        ...current,
                        title,
                        slug: current.isProjectPost || (current.slug && current.slug !== slugify(current.title))
                          ? current.slug
                          : slugify(title),
                      }))
                    }}
                    placeholder="عنوان المقال"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">Slug</label>
                  <Input value={editor.slug} onChange={(event) => setEditor((current) => ({ ...current, slug: event.target.value }))} placeholder="اسم الرابط" readOnly={editor.isProjectPost} />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">الحالة</label>
                  <select value={editor.status} onChange={(event) => setEditor((current) => ({ ...current, status: event.target.value as PostStatus }))} className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
                    <option value="draft">مسودة</option>
                    <option value="published">منشور</option>
                    <option value="scheduled">مجدول</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">تاريخ النشر</label>
                  <Input type="date" value={editor.publishedDate} onChange={(event) => setEditor((current) => ({ ...current, publishedDate: event.target.value }))} />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium">الملخص / الوصف</label>
                  <textarea value={editor.excerpt} onChange={(event) => setEditor((current) => ({ ...current, excerpt: event.target.value }))} className="min-h-24 w-full rounded-xl border border-input bg-background p-3 text-sm" placeholder="اكتب ملخصًا قصيرًا للمقال" />
                </div>

                <div className="md:col-span-2">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label className="block text-sm font-medium">المحتوى</label>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={formatEditorHtml}>
                        تنسيق HTML
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          captureInlineImageSelection()
                          inlineImageUploadRef.current?.click()
                        }}
                      >
                        <Upload className="h-4 w-4" /> رفع صورة
                      </Button>
                      <input
                        ref={inlineImageUploadRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => void uploadMedia(event, "inline-insert")}
                      />
                      <Button type="button" size="sm" variant="outline" onClick={openInlineImagePicker}>
                        <ImageIcon className="h-4 w-4" /> إدراج صورة
                      </Button>
                    </div>
                  </div>
                  <textarea
                    ref={contentTextareaRef}
                    value={editor.content}
                    onChange={(event) => setEditor((current) => ({ ...current, content: event.target.value }))}
                    onPaste={handleContentPaste}
                    className="min-h-64 w-full rounded-xl border border-input bg-background p-3 text-sm"
                    placeholder="اكتب المحتوى العربي هنا، يمكنك استخدام HTML أو نص عادي"
                  />

                  {inlineImages.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <p className="text-sm font-semibold">الصور الداخلية ({inlineImages.length})</p>
                      {inlineImages.map((image) => {
                        const media = mediaItems.find((item) => item.id === image.mediaId)
                        return (
                          <div key={image.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-2">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                                <Image src={media?.url ?? image.src} alt={/[\u0600-\u06FF]/.test(image.alt) ? image.alt : "صورة من مكتبة الوسائط"} fill unoptimized className="object-cover" />
                              </div>
                              <div className="min-w-0 text-xs">
                                <p className="truncate font-medium">{image.alt || "صورة بدون وصف بديل"}</p>
                                <p className="text-muted-foreground">{image.width}% • محاذاة {image.alignment}</p>
                                {image.caption && <p className="truncate text-muted-foreground">{image.caption}</p>}
                              </div>
                            </div>
                            <div className="flex shrink-0 gap-2">
                              <Button type="button" size="sm" variant="outline" onClick={() => openInlineImageEditor(image)}>تعديل</Button>
                              <Button type="button" size="sm" variant="destructive" onClick={() => removeInlineImage(image)} aria-label="حذف الصورة من المقال"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {inlineImagePanelOpen && (
                    <div className="mt-4 space-y-4 rounded-2xl border border-primary/30 bg-primary/5 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-bold">{inlineImageId ? "تعديل صورة داخلية" : "إدراج صورة داخل المحتوى"}</h3>
                        <Button type="button" size="sm" variant="ghost" onClick={() => setInlineImagePanelOpen(false)} aria-label="إغلاق"><X className="h-4 w-4" /></Button>
                      </div>

                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-primary/40 bg-background px-3 py-2 text-sm font-medium text-primary">
                        <Upload className="h-4 w-4" /> رفع صورة من الجهاز (WebP)
                        <input type="file" accept="image/*" className="hidden" onChange={(event) => void uploadMedia(event, "inline")} />
                      </label>

                      <div>
                        <p className="mb-2 text-sm font-medium">اختر من مكتبة الصور</p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                          {mediaItems.map((media) => (
                            <button
                              key={media.id}
                              type="button"
                              onClick={() => setInlineMediaId(media.id)}
                              className={`rounded-xl border p-1 text-right ${inlineMediaId === media.id ? "border-primary ring-2 ring-primary/30" : "border-border"}`}
                              aria-label={`اختيار الصورة ${media.fileName}`}
                            >
                              <span className="relative block h-16 overflow-hidden rounded-lg">
                                <Image src={media.url ?? "/"} alt="صورة من مكتبة الوسائط" fill unoptimized className="object-cover" />
                              </span>
                              <span className="mt-1 block truncate text-[10px]">{media.fileName}</span>
                            </button>
                          ))}
                        </div>
                        {mediaItems.length === 0 && <p className="text-xs text-muted-foreground">مكتبة الصور فارغة. ارفع صورة من الجهاز.</p>}
                        {hasMoreMedia && (
                          <Button type="button" size="sm" variant="outline" onClick={() => void loadMoreMedia()} disabled={loadingMoreMedia}>
                            {loadingMoreMedia ? "جارٍ تحميل الصور..." : "تحميل المزيد من الصور"}
                          </Button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-sm font-medium">الوصف البديل (Alt Text)</label>
                          <Input value={inlineAlt} onChange={(event) => setInlineAlt(event.target.value)} />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium">تعليق أسفل الصورة</label>
                          <Input value={inlineCaption} onChange={(event) => setInlineCaption(event.target.value)} />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium">حجم الصورة</label>
                          <select value={inlineWidth} onChange={(event) => setInlineWidth(Number(event.target.value))} className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
                            {[25, 50, 75, 100].map((width) => <option key={width} value={width}>{width}%</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium">محاذاة الصورة</label>
                          <select value={inlineAlignment} onChange={(event) => setInlineAlignment(event.target.value as InlineImageAlignment)} className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
                            <option value="right">يمين</option>
                            <option value="center">وسط</option>
                            <option value="left">يسار</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <Button type="button" onClick={saveInlineImage} disabled={!inlineMediaId}>
                          {inlineImageId ? "حفظ تعديلات الصورة" : "إدراج الصورة في موضع المؤشر"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">التصنيف</label>
                  <Input value={editor.category} onChange={(event) => setEditor((current) => ({ ...current, category: event.target.value }))} placeholder="اسم التصنيف" />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">الوسوم</label>
                  <Input value={editor.tags.join(", ")} onChange={(event) => setEditor((current) => ({ ...current, tags: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) }))} placeholder="وسم1, وسم2" />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium">صورة المقال الرئيسية</label>
                  <div className="rounded-2xl border border-dashed border-border bg-background p-3">
                    {featuredImageUrl ? (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-20 w-28 overflow-hidden rounded-xl">
                            <Image src={featuredImageUrl} alt={editor.title || "صورة المقال"} fill className="object-cover" unoptimized />
                          </div>
                          <div>
                            <p className="font-medium">{featuredImage?.fileName ?? editor.featuredImageUrl}</p>
                            {featuredImage && <p className="text-xs text-muted-foreground">{featuredImage.width}×{featuredImage.height} • WebP</p>}
                          </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setEditor((current) => ({ ...current, featuredImageId: undefined, featuredImageUrl: "" }))}>إزالة</Button>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">لا توجد صورة رئيسية مرفقة. ارفع صورة أو اخترها من مكتبة الصور.</p>
                    )}
                    <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-primary/30 px-3 py-2 text-sm font-medium text-primary">
                      <Upload className="h-4 w-4" /> رفع صورة رئيسية من الجهاز
                      <input type="file" accept="image/*" className="hidden" onChange={(event) => void uploadMedia(event, "featured")} />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-4 text-xl font-black">SEO</h2>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Focus Keyword</label>
                  <Input value={editor.seo.focusKeyword} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, focusKeyword: event.target.value } }))} placeholder="الكلمة المفتاحية" />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">عنوان SEO</label>
                  <Input value={editor.seo.title} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, title: event.target.value } }))} />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Meta Description</label>
                  <textarea value={editor.seo.description} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, description: event.target.value } }))} className="min-h-24 w-full rounded-xl border border-input bg-background p-3 text-sm" />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Canonical URL</label>
                  <Input value={editor.seo.canonicalUrl} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, canonicalUrl: event.target.value } }))} />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Robots</label>
                  <Input value={editor.seo.robots} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, robots: event.target.value } }))} />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Open Graph Title</label>
                  <Input value={editor.seo.ogTitle} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, ogTitle: event.target.value } }))} />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Open Graph Description</label>
                  <textarea value={editor.seo.ogDescription} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, ogDescription: event.target.value } }))} className="min-h-20 w-full rounded-xl border border-input bg-background p-3 text-sm" />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Open Graph Image</label>
                  <Input value={editor.seo.ogImage} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, ogImage: event.target.value } }))} />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Facebook Title</label>
                  <Input value={editor.seo.facebookTitle} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, facebookTitle: event.target.value } }))} />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Twitter Title</label>
                  <Input value={editor.seo.twitterTitle} onChange={(event) => setEditor((current) => ({ ...current, seo: { ...current.seo, twitterTitle: event.target.value } }))} />
                </div>

                <details open className="rounded-2xl border border-border p-3">
                  <summary className="cursor-pointer text-sm font-semibold">Schema.org الأصلية الكاملة</summary>
                  <textarea
                    value={editor.sourceSchemaJson}
                    onChange={(event) => setEditor((current) => ({ ...current, sourceSchemaJson: event.target.value }))}
                    className="mt-3 min-h-64 w-full rounded-xl border border-input bg-background p-3 font-mono text-xs"
                    aria-label="JSON Schema.org"
                    spellCheck={false}
                  />
                </details>

                {editor.faqSchemaJson !== "{}" && (
                  <details className="rounded-2xl border border-border p-3">
                    <summary className="cursor-pointer text-sm font-semibold">FAQ Schema الأصلية</summary>
                    <textarea
                      value={editor.faqSchemaJson}
                      onChange={(event) => setEditor((current) => ({ ...current, faqSchemaJson: event.target.value }))}
                      className="mt-3 min-h-48 w-full rounded-xl border border-input bg-background p-3 font-mono text-xs"
                      aria-label="JSON FAQ Schema"
                      spellCheck={false}
                    />
                  </details>
                )}

                <div className="rounded-2xl bg-muted p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium">نتيجة SEO</span>
                    <span className="text-lg font-black text-primary">{seoSummary.score}/100</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-background">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${seoSummary.score}%` }} />
                  </div>

                  <div className="mt-3 space-y-2 text-sm">
                    <div>
                      <p className="font-semibold">التحسينات المطلوبة:</p>
                      {seoSummary.issues.length === 0 ? <p className="text-emerald-700">لا توجد مشاكل</p> : seoSummary.issues.map((issue) => <p key={issue} className="text-muted-foreground">• {issue}</p>)}
                    </div>
                    <div>
                      <p className="font-semibold">العناصر الناجحة:</p>
                      {seoSummary.positives.length === 0 ? <p className="text-muted-foreground">لا توجد عناصر مثبتة حتى الآن</p> : seoSummary.positives.map((item) => <p key={item} className="text-muted-foreground">• {item}</p>)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-4 text-xl font-black">التصنيفات</h2>
              <form className="space-y-3" onSubmit={handleCategorySubmit}>
                <Input name="categoryName" placeholder="اسم التصنيف" />
                <Input name="categoryDescription" placeholder="وصف التصنيف" />
                <Button type="submit" className="w-full">إضافة تصنيف</Button>
              </form>

              <div className="mt-4 space-y-2">
                {categories.map((category) => (
                  <div key={category.id} className="flex items-center justify-between rounded-xl bg-background p-2">
                    <div>
                      <p className="font-medium">{category.name}</p>
                      <p className="text-xs text-muted-foreground">/{category.slug}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteCategory(category.id, category.slug)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-4 text-xl font-black">الوسوم</h2>
              <form className="space-y-3" onSubmit={handleTagSubmit}>
                <Input name="tagName" placeholder="اسم الوسم" />
                <Button type="submit" className="w-full">إضافة وسم</Button>
              </form>

              <div className="mt-4 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span key={tag.id} className="inline-flex items-center gap-2 rounded-full bg-muted px-2 py-1 text-xs">
                    {tag.name}
                    <button type="button" onClick={() => handleDeleteTag(tag.id, tag.slug)} className="text-muted-foreground hover:text-destructive">×</button>
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-4 text-xl font-black">مكتبة الصور</h2>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-3 text-sm font-medium text-primary">
                <Upload className="h-4 w-4" />
                رفع صورة جديدة إلى مكتبة WebP
                <input type="file" accept="image/*" className="hidden" onChange={uploadMedia} />
              </label>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {mediaItems.map((media) => {
                  const isUsed = usedMediaIds.has(media.id)
                  return (
                    <div key={media.id} className="rounded-2xl border border-border bg-background p-2">
                      <div className="relative h-24 w-full overflow-hidden rounded-xl">
                        <Image src={media.url ?? "/"} alt="صورة من مكتبة الوسائط" fill className="object-cover" unoptimized />
                      </div>
                      <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                        <p className="truncate font-medium">{media.fileName}</p>
                        <p>{media.width} × {media.height}</p>
                        <p>{(media.sizeBytes / 1024).toFixed(1)} KB</p>
                      </div>
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(`${window.location.origin}${media.url}`)}>نسخ الرابط</Button>
                        <Button size="sm" variant="outline" onClick={() => setEditor((current) => ({ ...current, featuredImageId: media.id, featuredImageUrl: "" }))}>تعيين رئيسية</Button>
                        <Button size="sm" variant="destructive" onClick={() => void handleDeleteMedia(media.id, isUsed)} disabled={isUsed}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  )
                })}
              </div>
              {hasMoreMedia && (
                <Button className="mt-4 w-full" variant="outline" onClick={() => void loadMoreMedia()} disabled={loadingMoreMedia}>
                  {loadingMoreMedia ? "جارٍ تحميل الصور..." : "تحميل المزيد من الصور"}
                </Button>
              )}
            </div>
          </aside>
        </section>
      </div>
    </main>
  )
                           }

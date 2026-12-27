import type { MetadataRoute } from "next"
import { unstable_cache } from "next/cache"

import { projects } from "@/data/projects"
import { services } from "@/data/services"
import { siteConfig } from "@/data/site"
import staticSitemapPosts from "@/data/sitemap-posts.json"
import { getAdminDb, hasFirebaseAdminConfig } from "@/lib/firebase-admin"

export const revalidate = 86400

const publishedSitemapPostsTag = "published-sitemap-posts"

const staticPages = [
  "",
  "/about",
  "/services",
  "/projects",
  "/contact",
  "/reviews",
  "/privacy",
  "/terms",
  "/blog",
  ...services.map(({ slug }) => `/services/${slug}`),
  ...projects.map(({ slug }) => `/projects/${slug}`),
]

function getLastModified(value: unknown): Date | undefined {
  const date = value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function"
    ? value.toDate()
    : value
  if (date instanceof Date && Number.isFinite(date.getTime())) return date
  if (typeof date === "string" || typeof date === "number") {
    const parsedDate = new Date(date)
    if (Number.isFinite(parsedDate.getTime())) return parsedDate
  }
  return undefined
}

const getPublishedSitemapPosts = unstable_cache(async () => {
  const snapshot = await getAdminDb()
    .collection("posts")
    .where("status", "==", "published")
    .select("slug", "updatedAt", "status")
    .get()
  const postsBySlug = new Map<string, Date | undefined>()

  for (const document of snapshot.docs) {
    const data = document.data()
    const slug = typeof data.slug === "string" ? data.slug.trim() : ""
    if (data.status !== "published" || !slug) continue

    const lastModified = getLastModified(data.updatedAt)
    const existingLastModified = postsBySlug.get(slug)
    if (
      !postsBySlug.has(slug)
      || (lastModified && (!existingLastModified || lastModified > existingLastModified))
    ) {
      postsBySlug.set(slug, lastModified)
    }
  }

  return [...postsBySlug].map(([slug, lastModified]) => ({
    url: `${siteConfig.url}/blog/${encodeURIComponent(slug)}`,
    ...(lastModified ? { lastModified } : {}),
  }))
}, ["published-sitemap-posts"], {
  revalidate: 86400,
  tags: [publishedSitemapPostsTag],
})

function getStaticSitemapPosts(): MetadataRoute.Sitemap {
  return staticSitemapPosts.flatMap(({ slug, lastModified }) => {
    const normalizedSlug = typeof slug === "string" ? slug.trim() : ""
    if (!normalizedSlug) return []

    const modified = getLastModified(lastModified)
    return [{
      url: `${siteConfig.url}/blog/${encodeURIComponent(normalizedSlug)}`,
      ...(modified ? { lastModified: modified } : {}),
    }]
  })
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articleEntries = hasFirebaseAdminConfig()
    ? await getPublishedSitemapPosts()
    : getStaticSitemapPosts()
  const pageEntries = staticPages.map((path) => ({ url: `${siteConfig.url}${path}` }))
  const entries = [...pageEntries, ...articleEntries]
  const entriesByUrl = new Map(entries.map((entry) => [entry.url, entry]))

  return [...entriesByUrl.values()]
}

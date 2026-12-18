import { createHash } from "node:crypto"

export function getPublishedCmsBlogPostCacheTag(slug) {
  let normalizedSlug = slug
  try {
    normalizedSlug = decodeURIComponent(slug)
  } catch {
    // Keep malformed path text stable; callers can still invalidate this exact input.
  }
  const slugHash = createHash("sha256").update(normalizedSlug, "utf8").digest("hex")
  return `published-cms-blog-post:${slugHash}`
}

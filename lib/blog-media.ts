import blogMediaMap from "@/data/blog-media-map.json"

type BlogPostWithMedia = {
  image: string
  contentAr: string
}

export function getBlogMediaUrl(source: string): string {
  const normalized = source.trim().replace(/&amp;/gi, "&")
  let pathname = normalized
  try {
    pathname = new URL(normalized, "https://local.invalid").pathname
  } catch {
    pathname = normalized.split(/[?#]/, 1)[0]
  }
  try {
    pathname = decodeURIComponent(pathname)
  } catch {
    // Keep malformed paths unchanged so they remain visible for diagnosis.
  }
  const originIndex = pathname.indexOf("/images/blog/")
  const staticPath = originIndex >= 0 ? pathname.slice(originIndex) : pathname
  return (blogMediaMap as Record<string, string>)[staticPath] ?? source
}

export function normalizeBlogMedia<T extends BlogPostWithMedia>(post: T): T {
  return {
    ...post,
    image: getBlogMediaUrl(post.image),
    contentAr: post.contentAr.replace(
      /(<img\b[^>]*\bsrc\s*=\s*)(["'])([^"']+)\2/gi,
      (_match, prefix: string, quote: string, source: string) =>
        `${prefix}${quote}${getBlogMediaUrl(source)}${quote}`,
    ),
  }
}

import blogMediaMap from "@/data/blog-media-map.json"

type StaticBlogPost = {
  image: string
  contentAr: string
}

export function getBlogMediaUrl(source: string): string {
  const normalized = source.trim().replace(/&amp;/gi, "&")
  const originIndex = normalized.indexOf("/images/blog/")
  const staticPath = originIndex >= 0
    ? normalized.slice(originIndex)
    : normalized
  return (blogMediaMap as Record<string, string>)[staticPath] ?? source
}

export function normalizeStaticBlogMedia<T extends StaticBlogPost>(post: T): T {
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

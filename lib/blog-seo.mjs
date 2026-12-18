function clean(value) {
  return typeof value === "string" ? value.trim() : ""
}

/**
 * @param {{ title: string, seoTitle?: string }} post
 */
export function getBlogSeoTitle(post) {
  return clean(post.seoTitle) || clean(post.title)
}

/**
 * @param {string} content
 * @param {string} baseUrl
 * @returns {Map<string, string>}
 */
export function getBlogImageAltMap(content, baseUrl) {
  const imageAlts = new Map()

  for (const [, attributes] of content.matchAll(/<img\b([^>]*)>/gi)) {
    const source = attributes.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    const alt = attributes.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    const altText = clean(alt?.[1] ?? alt?.[2])
    if (!source || !altText) continue

    const url = new URL((source[1] ?? source[2]).trim().replace(/&amp;/gi, "&"), baseUrl)
    if (url.protocol === "http:" || url.protocol === "https:") {
      imageAlts.set(url.toString(), altText)
    }
  }

  return imageAlts
}

export const SITE_URL = "https://www.cuttinganddrillingexperts.com"

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

function decodeXml(value) {
  return value.replace(/&(?:amp|lt|gt|quot|apos);/g, (entity) => ({
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": "\"",
    "&apos;": "'",
  })[entity])
}

function parseUrlset(xml, label) {
  const root = xml.match(/<urlset\b([^>]*)>/i)
  if (!root || !/<\/urlset>\s*$/i.test(xml)) {
    throw new Error(`${label} is not a valid sitemap urlset.`)
  }

  const bodyStart = root.index + root[0].length
  const bodyEnd = xml.toLowerCase().lastIndexOf("</urlset>")
  const body = xml.slice(bodyStart, bodyEnd)
  const entries = []
  const byUrl = new Map()
  const entryPattern = /<url\b[^>]*>[\s\S]*?<\/url>/gi
  let match
  let consumed = 0

  while ((match = entryPattern.exec(body)) !== null) {
    if (body.slice(consumed, match.index).trim()) {
      throw new Error(`${label} contains malformed XML between URL entries.`)
    }

    const loc = match[0].match(/<loc>([\s\S]*?)<\/loc>/i)
    if (!loc) throw new Error(`${label} contains a URL entry without <loc>.`)
    const url = decodeXml(loc[1].trim())
    if (byUrl.has(url)) throw new Error(`${label} contains a duplicate URL: ${url}`)

    const entry = { url, xml: match[0] }
    entries.push(entry)
    byUrl.set(url, entry)
    consumed = entryPattern.lastIndex
  }

  if (body.slice(consumed).trim()) {
    throw new Error(`${label} contains malformed XML after its URL entries.`)
  }

  return { attributes: root[1], entries, byUrl }
}

function renderUrlset(attributes, entries) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset${attributes}>\n${entries.map((entry) => entry.xml).join("\n")}\n</urlset>\n`
}

export function mergeUrlsetEntries(existingXml, generatedXml, label, { preserveExisting = false } = {}) {
  const existing = parseUrlset(existingXml, label)
  const generated = parseUrlset(generatedXml, `${label} generated data`)

  for (const entry of generated.entries) {
    const index = existing.entries.findIndex((item) => item.url === entry.url)
    if (index === -1) existing.entries.push(entry)
    else if (!preserveExisting) existing.entries[index] = entry
  }

  return renderUrlset(existing.attributes, existing.entries)
}

export function addImageSitemapEntries(xml, imagesByPageUrl, label) {
  const { attributes, entries } = parseUrlset(xml, label)
  const updatedEntries = entries.map((entry) => {
    const images = imagesByPageUrl.get(entry.url) ?? []
    let entryXml = entry.xml
    if (imagesByPageUrl.has(entry.url)) {
      const currentImages = new Set(images.map((image) => image.url))
      entryXml = entryXml.replace(/<image:image\b[\s\S]*?<\/image:image>/gi, (imageEntry) => {
        const location = imageEntry.match(/<image:loc>([\s\S]*?)<\/image:loc>/i)
        return location && currentImages.has(decodeXml(location[1].trim())) ? imageEntry : ""
      }).replace(/^[ \t]+\r?\n/gm, "")
    }
    const existingImages = new Set(
      [...entryXml.matchAll(/<image:loc>([\s\S]*?)<\/image:loc>/gi)]
        .map((match) => decodeXml(match[1].trim())),
    )
    const imageXml = images
      .filter((image) => !existingImages.has(image.url))
      .map((image) => {
        const caption = image.caption
          ? `\n      <image:caption>${escapeXml(image.caption)}</image:caption>`
          : ""
        return `    <image:image>\n      <image:loc>${escapeXml(image.url)}</image:loc>${caption}\n    </image:image>`
      })
      .join("\n")

    return {
      url: entry.url,
      xml: imageXml
        ? entryXml.replace(/<\/url>\s*$/i, `\n${imageXml}\n</url>`)
        : entryXml,
    }
  })
  const hasImages = updatedEntries.some((entry) => /<image:image\b/i.test(entry.xml))
  const imageNamespace = /\bxmlns:image\s*=/.test(attributes)
    ? attributes
    : `${attributes} xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"`

  return renderUrlset(hasImages ? imageNamespace : attributes, updatedEntries)
}

export function extractUrlsetEntries(xml, label) {
  return parseUrlset(xml, label)
}

export function createUrlset(entries, attributes) {
  return renderUrlset(attributes, entries)
}

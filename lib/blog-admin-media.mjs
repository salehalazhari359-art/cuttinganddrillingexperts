export function getFeaturedImageUrlFromPostData(data, featuredImageId) {
  const featuredImageUrl = typeof data.featuredImageUrl === "string"
    ? data.featuredImageUrl.trim()
    : ""
  if (featuredImageUrl) return featuredImageUrl
  if (featuredImageId) return ""

  const schema = data.schema && typeof data.schema === "object" ? data.schema : {}
  const image = schema.image
  if (typeof image === "string") return image
  return image && typeof image.url === "string" ? image.url : ""
}

export function getArticleCity(text: string, slug?: string): string
export function buildArticleKeywords(title: string, city?: string): string[]
export function getArticleFaqSchema(
  content: string,
  storedFaqSchema?: Record<string, unknown>,
): Record<string, unknown> | undefined
export function createArticleSchema(options: {
  title: string
  slug: string
  description: string
  image: string | string[]
  city: string
  datePublished?: string
  dateModified?: string
  storedSchema?: Record<string, unknown>
  canonicalUrl?: string
  siteUrl: string
  organizationId: string
  websiteId: string
}): Record<string, unknown>

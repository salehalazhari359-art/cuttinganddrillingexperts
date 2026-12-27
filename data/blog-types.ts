export type BlogPostSummary = {
  title: string
  slug: string
  date: string
  image: string
  description: string
}

export type LegacyBlogSchemaSummary = {
  mainEntityOfPage?: { "@id"?: string }
  url?: string
  keywords?: string[]
  articleSection?: string
  headline?: string
  description?: string
}

export type LegacyBlogSeoSummary = BlogPostSummary & {
  schema: LegacyBlogSchemaSummary
}

export type LegacyBlogPost = BlogPostSummary & {
  contentAr: string
  schema: {
    [key: string]: unknown
  }
  faqSchema?: Record<string, unknown>
  canonicalUrl?: string
  seoTitle?: string
  [key: string]: unknown
}

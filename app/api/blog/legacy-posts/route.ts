import { NextResponse } from "next/server"

import { blogNewestFirst } from "@/data/blog"

function getSchema(post: (typeof blogNewestFirst)[number]) {
  return post.schema as Record<string, unknown>
}

function getSchemaKeywords(schema: Record<string, unknown>) {
  return Array.isArray(schema.keywords)
    ? schema.keywords.filter((keyword): keyword is string => typeof keyword === "string")
    : []
}

export async function GET() {
  const response = NextResponse.json(
    blogNewestFirst.map((post) => {
      const schema = getSchema(post)
      const mainEntity = schema.mainEntityOfPage
      const canonicalUrl =
        mainEntity && typeof mainEntity === "object" && "@id" in mainEntity
          ? String(mainEntity["@id"] ?? "")
          : typeof schema.url === "string" ? schema.url : ""
      const keywords = getSchemaKeywords(schema)

      return {
        title: post.title,
        slug: post.slug,
        date: post.date,
        image: post.image,
        description: post.description,
        category: typeof schema.articleSection === "string" ? schema.articleSection : "",
        tags: keywords,
        seo: {
          focusKeyword: keywords[0] ?? "",
          title: typeof schema.headline === "string" ? schema.headline : post.title,
          description: typeof schema.description === "string" ? schema.description : post.description,
          canonicalUrl,
          robots: "index,follow",
          ogTitle: "",
          ogDescription: "",
          ogImage: "",
          facebookTitle: "",
          twitterTitle: "",
        },
      }
    }),
  )
  response.headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800, stale-if-error=604800",
  )
  return response
}

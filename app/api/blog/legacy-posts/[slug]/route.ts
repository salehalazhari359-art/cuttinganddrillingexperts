import { NextResponse } from "next/server"

import { getStaticBlogPost } from "@/data/blog"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const post = await getStaticBlogPost(slug)

  if (!post) {
    return NextResponse.json({ error: "المقال غير موجود" }, { status: 404 })
  }

  const schema = post.schema as Record<string, unknown>
  const mainEntity = schema.mainEntityOfPage
  const canonicalUrl =
    mainEntity && typeof mainEntity === "object" && "@id" in mainEntity
      ? String(mainEntity["@id"] ?? "")
      : typeof schema.url === "string" ? schema.url : ""
  const tags = Array.isArray(schema.keywords)
    ? schema.keywords.filter((keyword): keyword is string => typeof keyword === "string")
    : []

  const response = NextResponse.json({
    title: post.title,
    slug: post.slug,
    date: post.date,
    image: post.image,
    description: post.description,
    category: typeof schema.articleSection === "string" ? schema.articleSection : "",
    tags,
    seo: {
      focusKeyword: tags[0] ?? "",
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
    contentAr: post.contentAr,
    schema,
    faqSchema: "faqSchema" in post ? post.faqSchema : null,
  })
  response.headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800, stale-if-error=604800",
  )
  return response
}

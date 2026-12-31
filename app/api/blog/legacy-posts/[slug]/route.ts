import { NextResponse } from "next/server"

import { getPublishedCmsBlogPost, normalizeBlogSlug } from "@/lib/blog-content"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug: rawSlug } = await params
  const slug = normalizeBlogSlug(rawSlug)
  const post = await getPublishedCmsBlogPost(slug)

  if (!post) {
    return NextResponse.json({ error: "المقال غير موجود" }, { status: 404 })
  }

  const schema = post.schema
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
      title: post.seoTitle || (typeof schema.headline === "string" ? schema.headline : post.title),
      description: post.description,
      canonicalUrl: post.canonicalUrl ?? canonicalUrl,
      robots: "index,follow",
      ogTitle: post.ogTitle ?? "",
      ogDescription: post.ogDescription ?? "",
      ogImage: "",
      facebookTitle: post.facebookTitle ?? "",
      twitterTitle: post.twitterTitle ?? "",
    },
    contentAr: post.contentAr,
    schema,
    faqSchema: post.faqSchema ?? null,
  })
  response.headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800, stale-if-error=604800",
  )
  return response
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, BookOpen, Phone, Share2, UserRound } from "lucide-react"
import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { blogNewestFirst, getStaticBlogPost, type LegacyBlogPost } from "@/data/blog"
import { siteConfig } from "@/data/site"
import { ArticleActions } from "@/components/blog/article-actions"
import { PublicationTime } from "@/components/blog/publication-time"
import {
  normalizeBlogSlug,
  getPublishedCmsBlogPost,
  type CmsBlogPost,
} from "@/lib/blog-content"
import { BreadcrumbTrail } from "@/components/shared/breadcrumb-trail"
import {
  createOrganizationSchema,
  createWebsiteSchema,
  generateBreadcrumb,
} from "@/lib/schemas"
import { createArticleSchema, getArticleCity, getArticleFaqSchema, buildArticleKeywords } from "@/lib/blog-schema.mjs"
import { getBlogSeoTitle } from "@/lib/blog-seo.mjs"
import { formatSeoTitle } from "@/lib/seo"
import { getBlogMediaUrl, normalizeBlogMedia } from "@/lib/blog-media"

interface BlogPostPageProps {
  params: Promise<{
    slug: string
  }>
}

function getArticleImageUrls(image: string, content: string): string[] {
  const sources = [image]
  for (const [, attributes] of content.matchAll(/<img\b([^>]*)>/gi)) {
    const source = attributes.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    if (source) sources.push(source[1] ?? source[2])
  }

  return [...new Set(sources
    .map((source) => new URL(source.trim().replace(/&amp;/gi, "&"), siteConfig.url))
    .filter((url) => url.protocol === "http:" || url.protocol === "https:")
    .map((url) => url.toString()))]
}

const SITE_SHARE_IMAGE = "/images/services/cutting.jpg"

type ImageSize = { width: number; height: number }

function resolveShareImageUrl(image: string): string {
  const mapped = getBlogMediaUrl(image)
  if (/\/images\/blog\//i.test(mapped)) {
    return new URL(SITE_SHARE_IMAGE, siteConfig.url).toString()
  }
  const mediaPrefix = "/api/media/"
  if (mapped.startsWith(mediaPrefix)) {
    return new URL(`/api/og-image/${encodeURIComponent(mapped.slice(mediaPrefix.length))}`, siteConfig.url).toString()
  }
  return new URL(mapped, siteConfig.url).toString()
}

function readImageSize(bytes: Uint8Array): ImageSize | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { width: view.getUint32(16), height: view.getUint32(20) }
  }

  if (bytes.length > 10 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return { width: bytes[6] | (bytes[7] << 8), height: bytes[8] | (bytes[9] << 8) }
  }

  if (
    bytes.length > 30 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    const chunk = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15])
    if (chunk === "VP8X") {
      return {
        width: 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)),
        height: 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)),
      }
    }
    if (chunk === "VP8 ") {
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff }
    }
    if (chunk === "VP8L") {
      const bits = bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24)
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
    }
    return
  }

  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1
        continue
      }
      const marker = bytes[offset + 1]
      const length = (bytes[offset + 2] << 8) | bytes[offset + 3]
      if (length < 2) {
        offset += 1
        continue
      }
      const isStartOfFrame =
        marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
      if (isStartOfFrame) {
        return {
          height: (bytes[offset + 5] << 8) | bytes[offset + 6],
          width: (bytes[offset + 7] << 8) | bytes[offset + 8],
        }
      }
      offset += 2 + length
    }
  }

  return
}

async function getShareImageSize(url: string): Promise<ImageSize | undefined> {
  try {
    const response = await fetch(url, { next: { revalidate: 86400 } })
    if (!response.ok) return
    return readImageSize(new Uint8Array(await response.arrayBuffer()))
  } catch {
    return
  }
}

function getPostCanonicalUrl(post: CmsBlogPost | LegacyBlogPost, slug: string): string {
  const defaultCanonicalUrl = `${siteConfig.url}/blog/${slug}`
  return "canonicalUrl" in post &&
    typeof post.canonicalUrl === "string" &&
    post.canonicalUrl.startsWith(`${siteConfig.url}/blog/`)
    ? post.canonicalUrl
    : defaultCanonicalUrl
}

export function generateStaticParams() {
  return []
}

export const dynamicParams = true
export const dynamic = "force-dynamic"
export const revalidate = 0

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params
  const slug = normalizeBlogSlug(rawSlug)
  const cmsPost: CmsBlogPost | undefined = await getPublishedCmsBlogPost(slug)
  const staticPost = cmsPost ? undefined : await getStaticBlogPost(slug)
  const foundPost = cmsPost ?? staticPost
  const post = foundPost && !cmsPost ? normalizeBlogMedia(foundPost) : foundPost
  const url = `${siteConfig.url}/blog/${slug}`

  if (!post) {
    return {
      title: formatSeoTitle("المقال غير موجود"),
      alternates: { canonical: url },
    }
  }

  const canonicalUrl = getPostCanonicalUrl(post, slug)
  const seoTitle = getBlogSeoTitle({
    title: post.title,
    ...("seoTitle" in post ? {
      seoTitle: post.seoTitle,
    } : {}),
  })
  const imageUrl = resolveShareImageUrl(post.image)
  const imageSize = await getShareImageSize(imageUrl)
  const shareDescription = post.description.trim().slice(0, 160)
  const cityName = getArticleCity(post.title, post.slug)
    || getArticleCity(post.description, post.slug)
    || "السعودية"

  return {
    title: seoTitle,
    description: post.description,
    keywords: buildArticleKeywords(post.title, cityName),
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: seoTitle,
      description: shareDescription,
      url: canonicalUrl,
      siteName: siteConfig.name,
      images: [
        {
          url: imageUrl,
          alt: seoTitle,
          type: "image/jpeg",
          ...(imageSize ? { width: imageSize.width, height: imageSize.height } : {}),
        },
      ],
      locale: "ar_SA",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description: shareDescription,
      images: [imageUrl],
      creator: "@CuttingDrillingExperts",
    },
    other: {
      "geo.placename": cityName,
      "geo.region": "SA",
      "og:image:secure_url": imageUrl,
      "og:image:type": "image/jpeg",
      ...(imageSize ? {
        "og:image:width": String(imageSize.width),
        "og:image:height": String(imageSize.height),
      } : {}),
      "twitter:image:alt": seoTitle,
    },
  }
}

export default async function BlogPostPage({
  params,
}: BlogPostPageProps) {
  const { slug: rawSlug } = await params
  const slug = normalizeBlogSlug(rawSlug)
  const cmsPost = await getPublishedCmsBlogPost(slug)
  const staticPost = cmsPost ? undefined : await getStaticBlogPost(slug)
  const foundPost = cmsPost ?? staticPost
  const post = foundPost && !cmsPost ? normalizeBlogMedia(foundPost) : foundPost

  if (!post) {
    notFound()
  }

  const canonicalUrl = getPostCanonicalUrl(post, slug)
  const faqSchema = getArticleFaqSchema(
    post.contentAr,
    "faqSchema" in post ? post.faqSchema : undefined,
  )
  const cityName = getArticleCity(post.title, post.slug)
    || getArticleCity(post.description, post.slug)
    || "السعودية"
  const articleSchema = createArticleSchema({
    title: post.title,
    slug: post.slug,
    description: post.description,
    image: getArticleImageUrls(post.image, post.contentAr),
    city: cityName,
    datePublished: post.date,
    dateModified: post.date,
    storedSchema: "schema" in post ? post.schema : undefined,
    canonicalUrl,
    siteUrl: siteConfig.url,
    organizationId: `${siteConfig.url}/#organization`,
    websiteId: `${siteConfig.url}/#website`,
  })
  const allPosts = blogNewestFirst
  const servicePatterns = [
    { key: "core-opening", terms: ["كور", "core"] },
    { key: "concrete-cutting", terms: ["قص", "cutting"] },
    { key: "concrete-drilling", terms: ["تخريم", "drilling"] },
    { key: "diamond-wire", terms: ["واير", "wire"] },
    { key: "elevator-openings", terms: ["مصعد", "elevator"] },
    { key: "epoxy-repair", terms: ["إيبوكسي", "epoxy"] },
    { key: "road-cutting", terms: ["طريق", "road"] },
  ]
  const getServiceKey = (text: string) =>
    servicePatterns.find((service) => service.terms.some((term) => text.includes(term)))?.key ?? "concrete-cutting"
  const getCityKey = (text: string) => {
    const cities = ["جدة", "مكة", "الطائف", "المدينة المنورة", "رابغ", "ثول", "ذهبان", "عسفان", "الجموم", "الليث", "الحوية", "الهدا"]
    return cities.find((city) => text.includes(city)) ?? ""
  }
  const currentService = getServiceKey(`${post.title} ${post.slug}`)
  const currentCity = getCityKey(`${post.title} ${post.slug}`)
  const candidates = allPosts
    .filter((p) => p.slug !== slug)
    .filter((p) => !/(الرياض|الدمام|ينبع)/.test(`${p.title} ${p.slug}`))
  const sameCitySameService = candidates
    .filter((p) => getCityKey(`${p.title} ${p.slug}`) === currentCity)
    .filter((p) => getServiceKey(`${p.title} ${p.slug}`) === currentService)
    .sort((a, b) => a.slug.localeCompare(b.slug, "ar"))
  const sameServiceOtherCity = candidates
    .filter((p) => getServiceKey(`${p.title} ${p.slug}`) === currentService)
    .filter((p) => getCityKey(`${p.title} ${p.slug}`) !== currentCity)
    .sort((a, b) => a.slug.localeCompare(b.slug, "ar"))
  const relatedPosts = [
    ...sameCitySameService.slice(0, 2),
    ...sameServiceOtherCity.slice(0, 1),
  ]
  if (relatedPosts.length < 3) {
    for (const candidate of candidates.sort((a, b) => a.slug.localeCompare(b.slug, "ar"))) {
      if (relatedPosts.length >= 3) break
      if (!relatedPosts.some((postItem) => postItem.slug === candidate.slug)) relatedPosts.push(candidate)
    }
  }
  const breadcrumbSchema = generateBreadcrumb(post.title, `/blog/${post.slug}`, "المدونة")
  const attributeEscapes: Record<string, string> = {
      "&": "&amp;",
      '"': "&quot;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
  }
  const escapeAttribute = (value: string) =>
    value.replace(/[&"<>']/g, (character) => attributeEscapes[character])
  const fallbackImageAlt = escapeAttribute(
    `${getServiceKey(`${post.title} ${post.slug}`) === "concrete-cutting" ? "قص الخرسانة" : "تخريم وفتح كور"} في ${cityName || "جدة"}`.slice(0, 100),
  )
  const sanitizedContent = (post.contentAr || "")
    .replace(/<h1\b/gi, "<h2")
    .replace(/<\/h1>/gi, "</h2>")
    .replace(/<img\b[^>]*>/gi, (imageTag) => {
      const currentAlt = imageTag.match(/\balt=(["'])(.*?)\1/i)
      return currentAlt
        ? imageTag.replace(currentAlt[0], `alt="${fallbackImageAlt}"`)
        : imageTag.replace(/\/?>$/, (ending) => ` alt="${fallbackImageAlt}"${ending}`)
    })

  return (
    <>
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              createOrganizationSchema(),
              createWebsiteSchema(),
              articleSchema,
              breadcrumbSchema,
              ...(faqSchema ? [faqSchema] : []),
            ],
          }),
        }}
      />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-br from-background via-background to-accent/10 pb-12 pt-28 sm:pb-16 sm:pt-32 lg:pt-36">
          <div className="container mx-auto px-4">
            <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12" dir="rtl">
              <div className="text-right">
                <BreadcrumbTrail
                  title={post.title}
                  slug={`/blog/${post.slug}`}
                  section="المدونة"
                  includeSchema={false}
                  className="mb-5 text-muted-foreground"
                />
                <Link
                  href="/blog"
                  className="mb-7 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-card/80 px-4 py-2 text-sm font-semibold text-accent-foreground shadow-sm transition-colors hover:border-accent/50 hover:bg-card"
                >
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                  <span>العودة للمدونة</span>
                </Link>

                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-card/80 px-3 py-1.5 text-sm font-bold text-accent-foreground shadow-sm">
                  <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>من مدونة خبراء القص والتخريم</span>
                </div>

                <h1 className="mb-5 text-3xl font-black leading-[1.4] text-foreground sm:text-4xl lg:text-[2.8rem]">
                  {post.title}
                </h1>

                <p className="max-w-3xl text-base leading-8 text-muted-foreground sm:text-lg">
                  {post.description}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-2 rounded-full bg-accent/15 px-3.5 py-2 font-semibold text-accent-foreground">
                    <UserRound className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>{siteConfig.name}</span>
                  </span>
                  <PublicationTime date={post.date} showCalendarIcon />
                </div>
              </div>

              <figure className="relative aspect-[3/2] overflow-hidden rounded-2xl border-4 border-white bg-card shadow-2xl shadow-foreground/15">
                <Image
                  src={post.image}
                  alt={post.title}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  priority
                />
              </figure>
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="border-t border-border bg-muted/40 py-9 sm:py-14 lg:py-16">
          <div className="container mx-auto px-4">
            <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
              <div className="min-w-0">
                <div
                  className="blog-article rounded-3xl border border-border bg-card px-5 py-7 shadow-lg shadow-primary/5 sm:px-9 sm:py-11 lg:px-12"
                  dangerouslySetInnerHTML={{
                    __html: sanitizedContent,
                  }}
                />

                <div className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
                  <div className="mb-4 flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-foreground">
                      <Share2 className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="font-bold text-foreground">
                        شارك المقال
                      </h2>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        اختر التطبيق المناسب أو انسخ الرابط لإرساله بنفسك.
                      </p>
                    </div>
                  </div>
                  <ArticleActions
                    title={post.title}
                    url={`${siteConfig.url}/blog/${post.slug}`}
                  />
                </div>
              </div>

              <aside className="space-y-5 lg:sticky lg:top-32">
                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
                  <h2 className="mb-5 text-lg font-bold text-foreground">
                    مقالات ذات صلة
                  </h2>

                  <div className="space-y-4">
                    {relatedPosts.map((relatedPost) => (
                      <Link
                        key={relatedPost.slug}
                        href={`/blog/${relatedPost.slug}`}
                        className="group flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-muted"
                      >
                        <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg">
                          <Image
                            src={getBlogMediaUrl(relatedPost.image)}
                            alt={relatedPost.title}
                            fill
                            unoptimized
                            sizes="80px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>

                        <div className="flex-1">
                          <h3 className="line-clamp-2 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                            {relatedPost.title.trim()}
                          </h3>

                          <p className="text-xs text-muted-foreground mt-1">
                            <PublicationTime date={relatedPost.date} />
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                  <Link
                    href={`/services/${currentService}`}
                    className="mt-5 inline-flex w-full items-center justify-center rounded-xl border border-primary/20 px-4 py-3 text-sm font-bold text-primary transition-colors hover:bg-primary/5"
                  >
                    عرض صفحة الخدمة المناسبة
                  </Link>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-foreground shadow-lg sm:p-6">
                  <p className="text-lg font-bold">تحتاج مساعدة في مشروعك؟</p>
                  <p className="mt-2 text-sm leading-6 text-primary-foreground/80">
                    تواصل معنا لمعرفة الخدمة المناسبة وتنسيق طلبك.
                  </p>
                  <a
                    href={`tel:${siteConfig.phone}`}
                    className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 font-bold text-primary transition-transform hover:-translate-y-0.5"
                  >
                    <Phone className="h-4 w-4" />
                    <span dir="ltr">{siteConfig.phone}</span>
                  </a>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </main>

      <PageEnd />
      <FloatingButtons />
    </>
  )
}

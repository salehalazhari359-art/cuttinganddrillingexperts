import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { BlogListing } from "@/components/blog/blog-listing"
import { blogNewestFirst } from "@/data/blog"
import { siteConfig } from "@/data/site"
import { buildPageKeywords, formatSeoTitle } from "@/lib/seo"
import { getPublishedCmsBlogPosts } from "@/lib/blog-content"
import { normalizeStaticBlogMedia } from "@/lib/blog-media"

// =====================================================
// SEO
// =====================================================

const pageTitle = formatSeoTitle("مدونة قص وتخريم الخرسانة في السعودية")

const pageDescription =
  "مدونة قص وتخريم الخرسانة في السعودية من خبراء القص والتخريم: مقالات عن قص الخرسانة المسلحة، تخريم الخرسانة، فتح الكور، قص الجدران والأرضيات، فتحات المصاعد، المعدات، والأسعار والعوامل المؤثرة في التكلفة."

const pageUrl = `${siteConfig.url}/blog`

const pageImage =
  `${siteConfig.url}/images/hero/hero-1.jpg`

const POSTS_PER_PAGE = 18

function resolvePage(raw: string | undefined) {
  const parsed = Number.parseInt(raw ?? "1", 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

function pageUrlFor(page: number) {
  return page <= 1 ? pageUrl : `${pageUrl}/page/${page}`
}

async function getBlogCardPosts() {
  const cmsPosts = await getPublishedCmsBlogPosts()
  const cmsSlugs = new Set(cmsPosts.map((post) => post.slug))
  const sortedPosts = [
    ...blogNewestFirst.filter((post) => !cmsSlugs.has(post.slug)),
    ...cmsPosts,
  ].map((post) => "schema" in post ? normalizeStaticBlogMedia(post) : post)
    .sort((a, b) => {
      if (a.slug === "concrete-cutting-drilling-jeddah") return -1
      if (b.slug === "concrete-cutting-drilling-jeddah") return 1
      return Date.parse(b.date) - Date.parse(a.date)
    })
  const blogCardPosts = sortedPosts.map(({ slug, title, image, date, description }) => ({
    slug,
    title,
    image,
    date,
    description,
  }))
  const totalPages = Math.max(1, Math.ceil(blogCardPosts.length / POSTS_PER_PAGE))

  return { blogCardPosts, totalPages }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>
}): Promise<Metadata> {
  const { page: rawPage } = await params
  const { totalPages } = await getBlogCardPosts()
  const requestedPage = Math.min(resolvePage(rawPage), totalPages)

  return {
  title: `${pageTitle} - صفحة ${requestedPage}`,

  description: pageDescription,
  keywords: buildPageKeywords("مدونة قص وتخريم الخرسانة في السعودية", "السعودية"),
  other: { "geo.placename": "السعودية", "geo.region": "SA" },

  authors: [
    {
      name: "خبراء القص والتخريم",
    },
  ],

  creator: "خبراء القص والتخريم",
  publisher: "خبراء القص والتخريم",

  metadataBase: new URL(siteConfig.url),

  alternates: {
    canonical: pageUrlFor(requestedPage),
    types: {
      ...(requestedPage > 1 ? { prev: pageUrlFor(requestedPage - 1) } : {}),
      ...(requestedPage < totalPages ? { next: pageUrlFor(requestedPage + 1) } : {}),
    },
  },
  robots: {
    index: true,
    follow: true,

    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  openGraph: {
    type: "website",
    locale: "ar_SA",
    url: pageUrl,
    siteName: siteConfig.name,

    title: pageTitle,

    description: pageDescription,

    images: [
      {
        url: pageImage,
        width: 1200,
        height: 630,
        alt: "قص وتخريم الخرسانة في السعودية - خبراء القص والتخريم",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",

    title: pageTitle,

    description: pageDescription,

    images: [pageImage],
  },
  }
}

export const revalidate = 3600

export async function generateStaticParams() {
  const { totalPages } = await getBlogCardPosts()
  const pages: { page: string }[] = []
  for (let page = 2; page <= totalPages; page += 1) {
    pages.push({ page: String(page) })
  }
  return pages
}

export default async function BlogPage({
  params,
}: {
  params: Promise<{ page: string }>
}) {
  const { page: rawPage } = await params
  const { blogCardPosts, totalPages } = await getBlogCardPosts()
  const pageNumber = Math.min(resolvePage(rawPage), totalPages)

  if (pageNumber < 2) {
    notFound()
  }

  const pagePosts = blogCardPosts.slice((pageNumber - 1) * POSTS_PER_PAGE, pageNumber * POSTS_PER_PAGE)

  return <BlogListing pagePosts={pagePosts} pageNumber={pageNumber} totalPages={totalPages} />
}

import type { Metadata } from "next"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { HeroSection } from "@/components/home/hero-section"
import { ServicesSection } from "@/components/home/services-section"
import { AboutSection } from "@/components/home/about-section"
import { ProjectsSection } from "@/components/home/projects-section"
import { CTASection } from "@/components/home/cta-section"
import { BlogSection } from "@/components/home/blog-section"
import { CoverageMapSection } from "@/components/home/coverage-map-section"
import { DeferredReviewSection } from "@/components/reviews/deferred-review-section"
import { MakkahRegionMap } from "@/components/shared/makkah-region-map"
import { siteConfig } from "@/data/site"
import { BreadcrumbTrail } from "@/components/shared/breadcrumb-trail"
import {
  createOrganizationSchema,
  generateBreadcrumb,
} from "@/lib/schemas"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: {
    absolute: "قص وتخريم الخرسانة بجدة ومكة والطائف | خبراء القص والتخريم",
  },

  description:
    "خدمات قص وتخريم الخرسانة في جدة ومكة والطائف والمدينة المنورة والمناطق القريبة بدقة واحتراف. اتصل الآن 0565883781.",

  keywords: [
    "خبراء القص والتخريم",
    "قص خرسانة جدة",
    "تخريم خرسانة جدة",
    "فتح كور جدة",
    "قص خرسانة مكة",
    "تخريم خرسانة مكة",
    "فتح كور مكة",
    "قص خرسانة الطائف",
    "تخريم خرسانة الطائف",
    "فتح كور الطائف",
    "قص خرسانة السعودية",
    "تخريم خرسانة السعودية",
    "فتح كور السعودية",
    "شركة قص خرسانة السعودية",
    "شركة تخريم خرسانة السعودية",
  ],

  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,

  openGraph: {
    title:
      "قص وتخريم الخرسانة بجدة ومكة والطائف | خبراء القص والتخريم",

    description:
      "خدمات قص وتخريم الخرسانة في جدة ومكة والطائف والمدينة المنورة والمناطق القريبة بدقة واحتراف. اتصل الآن 0565883781.",

    siteName: siteConfig.name,

    images: [
      {
        url: `${siteConfig.url}/images/services/cutting.jpg`,
        width: 1024,
        height: 1024,
        alt: "قص وتخريم الخرسانة في السعودية",
      },
    ],

    locale: "ar_SA",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",

    title:
      "قص وتخريم الخرسانة بجدة ومكة والطائف | خبراء القص والتخريم",

    description:
      "خدمات قص وتخريم الخرسانة في جدة ومكة والطائف والمدينة المنورة والمناطق القريبة بدقة واحتراف. اتصل الآن 0565883781.",

    images: [`${siteConfig.url}/images/services/cutting.jpg`],
  },

  robots: {
    index: true,
    follow: true,

    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  alternates: {
    canonical: `${siteConfig.url}/`,
  },

  category: "construction",
}

export default function HomePage() {
  const breadcrumb = generateBreadcrumb("الرئيسية", "/", undefined)
  const homeSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteConfig.url}/#organization`,
        name: siteConfig.name,
        alternateName: "Cutting and Drilling Experts",
        url: `${siteConfig.url}/`,
        logo: `${siteConfig.url}/logo.png`,
        telephone: siteConfig.phone,
        email: siteConfig.email,
        description: createOrganizationSchema().description,
        areaServed: createOrganizationSchema().areaServed,
        sameAs: [
          "https://www.youtube.com/@CuttingDrillingExperts",
          "https://www.instagram.com/cuttinganddrillingexperts",
          "https://www.tiktok.com/@cuttingdrillingexperts",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${siteConfig.url}/#website`,
        url: `${siteConfig.url}/`,
        name: siteConfig.name,
        inLanguage: "ar",
        publisher: { "@id": `${siteConfig.url}/#organization` },
      },
      {
        "@type": "LocalBusiness",
        "@id": `${siteConfig.url}/#localbusiness`,
        name: siteConfig.name,
        url: `${siteConfig.url}/`,
        image: `${siteConfig.url}/logo.png`,
        telephone: siteConfig.phone,
        email: siteConfig.email,
        description: createOrganizationSchema().description,
        address: {
          "@type": "PostalAddress",
          addressLocality: "جدة",
          addressCountry: "SA",
        },
        areaServed: createOrganizationSchema().areaServed,
      },
      breadcrumb,
    ],
  }

  return (
    <>
      <meta property="og:url" content={`${siteConfig.url}/`} />
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema) }}
      />
      <main>
        <div className="container mx-auto px-4 pt-24">
          <BreadcrumbTrail title="الرئيسية" slug="/" includeSchema={false} />
        </div>
        <HeroSection />
        <AboutSection />
        <ServicesSection />
        <DeferredReviewSection section="reviews" />
        <ProjectsSection />
        <CTASection />
        <BlogSection />
        <CoverageMapSection />
      </main>

      <DeferredReviewSection section="form" />
      <MakkahRegionMap />
      <Footer />

      <FloatingButtons />
    </>
  )
}

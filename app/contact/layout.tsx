import type { Metadata } from "next"
import { siteConfig } from "@/data/site"
import { buildPageKeywords, formatSeoTitle } from "@/lib/seo"

export const metadata: Metadata = {
  title: formatSeoTitle("تواصل معنا | قص وتخريم الخرسانة في السعودية | 0565883781"),

  description:
    `تواصل مع خبراء القص والتخريم للحصول على أفضل خدمات قص وتخريم الخرسانة وفتح الكور في ${siteConfig.serviceAreaText} والسعودية. اتصل الآن ${siteConfig.phone} واحصل على استشارة مجانية وعرض سعر سريع.`,

  keywords: buildPageKeywords("تواصل معنا | قص وتخريم الخرسانة في السعودية", "السعودية"),
  other: { "geo.placename": "السعودية", "geo.region": "SA" },

  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,

  alternates: {
    canonical: `${siteConfig.url}/contact`,
  },

  openGraph: {
    title: formatSeoTitle("تواصل مع قص وتخريم الخرسانة في السعودية"),

    description:
      `اتصل الآن للحصول على خدمات قص وتخريم الخرسانة وفتح الكور بأحدث المعدات وبدون تكسير في ${siteConfig.serviceAreaText} والسعودية.`,

    url: `${siteConfig.url}/contact`,
    siteName: siteConfig.name,

    images: [
      {
        url: `${siteConfig.url}/images/hero/hero-1.jpg`,
        width: 1200,
        height: 630,
        alt: "تواصل مع خبراء القص والتخريم",
      },
    ],

    locale: "ar_SA",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",

    title: formatSeoTitle("تواصل معنا | 0565883781"),

    description:
      "أفضل خدمات قص وتخريم الخرسانة وفتح الكور في السعودية بأعلى جودة وسرعة تنفيذ.",

    images: [`${siteConfig.url}/images/hero/hero-1.jpg`],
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

  category: "construction",
}

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
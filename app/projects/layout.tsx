import type { Metadata } from "next"
import { siteConfig } from "@/data/site"
import { buildPageKeywords, formatSeoTitle } from "@/lib/seo"

export const metadata: Metadata = {
  title: formatSeoTitle("مشاريعنا | نماذج أعمال قص وتخريم الخرسانة في جدة ومكة المكرمة والطائف"),

  description:
    `شاهد أحدث مشاريعنا في قص وتخريم الخرسانة وفتح الكور في ${siteConfig.serviceAreaText} والسعودية. أكثر من 500 مشروع مكتمل بنجاح بأعلى معايير الجودة والدقة.`,

  keywords: buildPageKeywords("مشاريعنا | قص وتخريم الخرسانة في جدة ومكة المكرمة والطائف", "السعودية"),
  other: { "geo.placename": "السعودية", "geo.region": "SA" },

  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,

  alternates: {
    canonical: `${siteConfig.url}/projects`,
  },

  openGraph: {
    title: formatSeoTitle("مشاريع قص وتخريم الخرسانة في السعودية"),

    description:
      `نماذج أعمالنا في قص وتخريم الخرسانة وفتح الكور في ${siteConfig.serviceAreaText} مع تنفيذ أكثر من 500 مشروع بنجاح.`,

    url: `${siteConfig.url}/projects`,
    siteName: siteConfig.name,

    images: [
      {
        url: `${siteConfig.url}/images/hero/hero-3.jpg`,
        width: 1200,
        height: 630,
        alt: "مشاريع قص وتخريم الخرسانة في السعودية",
      },
    ],

    locale: "ar_SA",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",

    title: formatSeoTitle("مشاريعنا | قص وتخريم الخرسانة في السعودية"),

    description:
      `شاهد أعمالنا في قص وتخريم الخرسانة وفتح الكور في ${siteConfig.serviceAreaText}.`,

    images: [`${siteConfig.url}/images/hero/hero-3.jpg`],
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

export default function ProjectsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
import type { Metadata } from "next"
import { siteConfig } from "@/data/site"

interface PageMetadataOptions {
  title: string
  description: string
  path: string
  image: string
}

export function formatSeoTitle(title: string): string {
  const cleanTitle = title
    .split("|")
    .map((part) => part.replaceAll(siteConfig.name, "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" | ")

  return `${cleanTitle || "صفحة الموقع"} | ${siteConfig.name}`
}

export function getCityFromText(text: string): string {
  const normalized = (text || "").trim()

  if (/المدينة المنورة|مدينة المنورة|madinah|medina/i.test(normalized)) return "المدينة المنورة"
  if (/الدمام|دمام|dammam/i.test(normalized)) return "الدمام"
  if (/مكة المكرمة|مكة|makkah|mecca/i.test(normalized)) return "مكة المكرمة"
  if (/جدة|jeddah/i.test(normalized)) return "جدة"
  if (/الطائف|طائف|taif|tayf/i.test(normalized)) return "الطائف"
  if (/الرياض|رياض|riyadh/i.test(normalized)) return "الرياض"

  return "السعودية"
}

export function buildPageKeywords(title: string, city?: string): string[] {
  const cityName = city || getCityFromText(title)
  const cleaned = title
    .replace(/[|،,]/g, " ")
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean)

  return [...new Set([siteConfig.name, cityName, ...cleaned, "قص خرسانة", "تخريم خرسانة", "فتح كور"])].slice(0, 12)
}

export function createPageMetadata({
  title,
  description,
  path,
  image,
}: PageMetadataOptions): Metadata {
  const url = new URL(path, siteConfig.url).toString()
  const imageUrl = new URL(image, siteConfig.url).toString()
  const formattedTitle = formatSeoTitle(title)
  const cityName = getCityFromText(title)

  return {
    title: formattedTitle,
    description,
    keywords: buildPageKeywords(title, cityName),
    alternates: { canonical: url },
    openGraph: {
      title: formattedTitle,
      description,
      url,
      siteName: siteConfig.name,
      images: [{ url: imageUrl, alt: title }],
      locale: "ar_SA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: formattedTitle,
      description,
      images: [imageUrl],
    },
    other: {
      "geo.placename": cityName,
      "geo.region": "SA",
    },
  }
}

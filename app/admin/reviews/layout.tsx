import type { Metadata } from "next"
import { siteConfig } from "@/data/site"

export const metadata: Metadata = {
  alternates: {
    canonical: `${siteConfig.url}/admin/reviews`,
  },
  openGraph: {
    url: `${siteConfig.url}/admin/reviews`,
    title: "إدارة التقييمات | خبراء القص والتخريم",
    siteName: siteConfig.name,
  },
  robots: {
    index: false,
    follow: false,
  },
}

export default function AdminReviewsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}

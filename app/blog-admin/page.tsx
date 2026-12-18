import type { Metadata } from "next"
import { BlogAdminDashboard } from "@/components/blog/blog-admin-dashboard"
import { BreadcrumbTrail } from "@/components/shared/breadcrumb-trail"
import { siteConfig } from "@/data/site"
import { formatSeoTitle } from "@/lib/seo"

export const metadata: Metadata = {
  title: formatSeoTitle("إدارة المدونة"),
  alternates: { canonical: `${siteConfig.url}/blog-admin` },
  openGraph: {
    url: `${siteConfig.url}/blog-admin`,
    title: formatSeoTitle("إدارة المدونة"),
    siteName: siteConfig.name,
  },
  robots: { index: false, follow: false },
}

export default function BlogAdminPage() {
  return (
    <>
      <div className="container mx-auto px-4 pt-6">
        <BreadcrumbTrail title="إدارة المدونة" slug="/blog-admin" />
      </div>
      <BlogAdminDashboard />
    </>
  )
}

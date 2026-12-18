import type { Metadata } from "next"
import { BlogAdminDashboard } from "@/components/blog/blog-admin-dashboard"
import { BreadcrumbTrail } from "@/components/shared/breadcrumb-trail"
import { siteConfig } from "@/data/site"
import { formatSeoTitle } from "@/lib/seo"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params

  return {
    title: formatSeoTitle("تحرير مقال"),
    alternates: {
      canonical: `${siteConfig.url}/blog-admin/editor/${encodeURIComponent(slug)}`,
    },
    openGraph: {
      url: `${siteConfig.url}/blog-admin/editor/${encodeURIComponent(slug)}`,
      title: formatSeoTitle("تحرير مقال"),
      siteName: siteConfig.name,
    },
    robots: { index: false, follow: false },
  }
}

export default async function BlogAdminEditorPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return (
    <>
      <div className="container mx-auto px-4 pt-6">
        <BreadcrumbTrail
          title="تحرير مقال"
          slug={`/blog-admin/editor/${encodeURIComponent(slug)}`}
          section="إدارة المدونة"
        />
      </div>
      <BlogAdminDashboard editorSlug={slug} />
    </>
  )
}

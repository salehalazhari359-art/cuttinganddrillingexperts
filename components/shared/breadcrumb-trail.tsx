import Link from "next/link"
import {
  createOrganizationSchema,
  createWebsiteSchema,
  generateBreadcrumb,
} from "@/lib/schemas"

interface BreadcrumbTrailProps {
  title: string
  slug: string
  section?: string
  includeSchema?: boolean
  className?: string
}

export function BreadcrumbTrail({
  title,
  slug,
  section,
  includeSchema = true,
  className = "",
}: BreadcrumbTrailProps) {
  const breadcrumb = generateBreadcrumb(title, slug, section)
  const items = breadcrumb.itemListElement
  const pageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      createOrganizationSchema(),
      createWebsiteSchema(),
      breadcrumb,
    ],
  }

  return (
    <>
      <nav
        aria-label="مسار التنقل"
        className={`text-sm leading-6 ${className}`}
        dir="rtl"
      >
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {items.map((item, index) => (
            <li key={`${item.item}-${item.position}`} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true">/</span>}
              {index === items.length - 1 ? (
                <span aria-current="page">{item.name}</span>
              ) : (
                <Link href={new URL(item.item).pathname} className="hover:underline">
                  {item.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      {includeSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
        />
      )}
    </>
  )
}

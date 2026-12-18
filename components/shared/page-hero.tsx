import Image from "next/image"
import { BreadcrumbTrail } from "@/components/shared/breadcrumb-trail"

interface PageHeroProps {
  title: string
  description?: string
  image?: string
  slug: string
  section?: string
  breadcrumbTitle?: string
  includeBreadcrumbSchema?: boolean
}

export function PageHero({
  title,
  description,
  image = "/images/hero/hero-1.jpg",
  slug,
  section,
  breadcrumbTitle,
  includeBreadcrumbSchema = true,
}: PageHeroProps) {
  return (
    <section className="relative min-h-[300px] md:h-[400px] flex items-center pt-28 md:pt-36">
      {/* Background */}
      <div className="absolute inset-0">
        <Image
          src={image}
          alt={title}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-secondary/85" />
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 relative z-10 py-12 md:pt-20">
        <div className="max-w-2xl">
          <BreadcrumbTrail
            title={breadcrumbTitle ?? title}
            slug={slug}
            section={section}
            includeSchema={includeBreadcrumbSchema}
            className="mb-4 text-white/80"
          />
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight">
            {title}
          </h1>
          {description && (
            <p className="text-lg text-white/80 leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Calendar } from "lucide-react"

import { PublicationTime } from "@/components/blog/publication-time"

type BlogCardPost = {
  slug: string
  title: string
  image: string
  date: string
  description: string
}

export function BlogPostsPaginationContent({
  posts,
  page,
  totalPages,
}: {
  posts: BlogCardPost[]
  page: number
  totalPages: number
}) {
  const pageNumber = Math.min(Math.max(1, page), totalPages)
  const pagePosts = posts

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {pagePosts.map((post) => (
          <article
            key={post.slug}
            className="group overflow-hidden rounded-2xl border border-border border-t-2 border-t-accent bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
          >
            <Link
              href={`/blog/${post.slug}`}
              className="group block"
              aria-label={`قراءة مقال: ${post.title}`}
            >
              <div className="relative h-56 overflow-hidden">
                <Image
                  src={post.image}
                  alt={`${post.title} | خبراء القص والتخريم`}
                  loading="lazy"
                  unoptimized={post.image.startsWith("/api/media/")}
                  width={640}
                  height={360}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="h-56 w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-secondary/35 via-transparent to-transparent" />
              </div>

              <div className="p-5 sm:p-6">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <PublicationTime date={post.date} />
                </div>

                <h2 className="mb-2 text-lg font-bold leading-8 text-foreground transition-colors group-hover:text-primary sm:text-xl">
                  {post.slug === "concrete-cutting-drilling-jeddah"
                    ? "قص وتخريم الخرسانة بجدة | خبراء القص والتخريم"
                    : post.title}
                </h2>

                <p className="mb-5 line-clamp-3 text-sm leading-7 text-muted-foreground">
                  {post.description}
                </p>

                <div className="flex items-center gap-2 text-primary font-medium text-sm group-hover:gap-3 transition-all">
                  <span>اقرأ المزيد</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
            </Link>
          </article>
        ))}
      </div>

      <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="ترقيم صفحات المدونة">
        {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
          <Link
            key={number}
            href={number === 1 ? "/blog" : `/blog/page/${number}`}
            aria-current={number === pageNumber ? "page" : undefined}
            className={
              number === pageNumber
                ? "inline-flex min-w-10 items-center justify-center rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground"
                : "inline-flex min-w-10 items-center justify-center rounded-lg border border-border bg-card px-3 py-2 text-sm font-bold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            }
          >
            {number}
          </Link>
        ))}
      </nav>
    </>
  )
}

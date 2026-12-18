import Link from "next/link"
import { ArrowLeft, BookOpen } from "lucide-react"

type BlogArticleLink = {
  title: string
  slug: string
}

export const relatedBlogArticles = {
  about: [
    { title: "قص وتخريم الخرسانة بجدة", slug: "concrete-cutting-drilling-jeddah" },
    { title: "نصائح عن قص وتخريم الخرسانة", slug: "tips-concrete-cutting-and-drilling-jeddah" },
    { title: "فتح كور بجدة", slug: "sharikat-fath-kor-bijeddah" },
  ],
  services: [
    { title: "قص وتخريم الخرسانة بجدة", slug: "concrete-cutting-drilling-jeddah" },
    { title: "تخريم الخرسانة بجدة", slug: "concrete-drilling-company-jeddah" },
    { title: "فتح كور بجدة", slug: "sharikat-fath-kor-bijeddah" },
    { title: "فتحات المصاعد بجدة", slug: "qass-watakhreem-al-kharasana-w-fath-fathat-almasaed-wal-asaansir-bijeddah" },
  ],
  projects: [
    { title: "قص أرضيات خرسانية بجدة", slug: "floor-concrete-cutting-jeddah" },
    { title: "فتحات المصاعد بجدة", slug: "qass-watakhreem-al-kharasana-w-fath-fathat-almasaed-wal-asaansir-bijeddah" },
    { title: "قص الخرسانة بالواير الماسي بالطائف", slug: "diamond-wire-concrete-cutting-taif" },
  ],
  contact: [
    { title: "قص وتخريم الخرسانة بجدة", slug: "concrete-cutting-drilling-jeddah" },
    { title: "فتح كور بجدة", slug: "sharikat-fath-kor-bijeddah" },
    { title: "قص أرضيات خرسانية بجدة", slug: "floor-concrete-cutting-jeddah" },
  ],
  reviews: [
    { title: "نصائح عن قص وتخريم الخرسانة", slug: "tips-concrete-cutting-and-drilling-jeddah" },
    { title: "قص وتخريم الخرسانة بجدة", slug: "concrete-cutting-drilling-jeddah" },
  ],
  serviceDetails: {
    "concrete-cutting": [
      { title: "قص وتخريم الخرسانة بجدة", slug: "concrete-cutting-drilling-jeddah" },
      { title: "قص الخرسانة بجدة", slug: "sharikat-qass-khorasana-jeddah" },
    ],
    "concrete-drilling": [
      { title: "تخريم الخرسانة بجدة", slug: "concrete-drilling-company-jeddah" },
      { title: "فتح كور بجدة", slug: "sharikat-fath-kor-bijeddah" },
    ],
    "core-opening": [
      { title: "فتح كور بجدة", slug: "sharikat-fath-kor-bijeddah" },
      { title: "نصائح عن قص وتخريم الخرسانة", slug: "tips-concrete-cutting-and-drilling-jeddah" },
    ],
    "elevator-openings": [
      { title: "فتحات المصاعد بجدة", slug: "qass-watakhreem-al-kharasana-w-fath-fathat-almasaed-wal-asaansir-bijeddah" },
      { title: "قص وتخريم الخرسانة بجدة", slug: "concrete-cutting-drilling-jeddah" },
    ],
    "diamond-cutting": [
      { title: "قص الخرسانة بالمنشار الماسي بجدة", slug: "qass-khrsana-bil-manshar-al-mas-bijeddah" },
      { title: "قص وتخريم الخرسانة بجدة", slug: "concrete-cutting-drilling-jeddah" },
    ],
    "diamond-wire": [
      { title: "قص الخرسانة بالواير الماسي بالطائف", slug: "diamond-wire-concrete-cutting-taif" },
      { title: "قص الخرسانة بجدة", slug: "sharikat-qass-khorasana-jeddah" },
    ],
  } as Record<string, BlogArticleLink[]>,
} as const

export function RelatedBlogArticles({
  articles,
  title = "مقالات ذات صلة من مدونتنا",
}: {
  articles: readonly BlogArticleLink[]
  title?: string
}) {
  return (
    <section className="bg-muted/40 py-12 sm:py-16" aria-labelledby="related-blog-heading">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-primary" aria-hidden="true" />
            <h2 id="related-blog-heading" className="text-xl font-bold text-foreground sm:text-2xl">
              {title}
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <Link
                key={article.slug}
                href={`/blog/${article.slug}`}
                className="group flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <span>{article.title}</span>
                <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

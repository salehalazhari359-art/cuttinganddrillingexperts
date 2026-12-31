import Link from "next/link"
import Image from "next/image"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getPublishedCmsBlogPosts } from "@/lib/blog-content"

export async function BlogSection() {
  const latestPosts = [...(await getPublishedCmsBlogPosts())]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 3)

  return (
    <section className="border-y border-border/70 bg-background py-20">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-primary font-medium mb-2">المدونة</p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            أحدث مقالات جدة ومكة والطائف
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            نصائح ومعلومات مفيدة حول قص وتخريم الخرسانة وفتح الكور.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {latestPosts.map((post) => (
            <article
              key={post.slug}
              className="group overflow-hidden rounded-2xl border border-border border-t-2 border-t-accent bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
            >
              <Link href={`/blog/${post.slug}`} className="group block">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={post.image}
                    alt={post.title.trim()}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-secondary/35 via-transparent to-transparent" />
                </div>
                <div className="p-5 sm:p-6">
                  <h3 className="line-clamp-2 text-lg font-bold leading-8 text-foreground transition-colors group-hover:text-primary sm:text-xl">
                    {post.title.trim()}
                  </h3>
                  <p className="mt-3 line-clamp-3 text-sm leading-7 text-muted-foreground">
                    {post.description.trim()}
                  </p>
                  <span className="inline-flex items-center gap-2 mt-5 text-primary text-sm font-medium">
                    قراءة المقال
                    <ArrowLeft className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>

        <div className="text-center mt-10">
          <Button asChild variant="outline">
            <Link href="/blog" className="inline-flex items-center gap-2">
              عرض كل المقالات
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
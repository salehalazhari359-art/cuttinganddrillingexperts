import Link from "next/link"
import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { PageHero } from "@/components/shared/page-hero"
import { RelatedBlogArticles, relatedBlogArticles } from "@/components/shared/related-blog-articles"
import { projects } from "@/data/projects"

export const dynamic = "force-static"

export default function ProjectsPage() {
  return (
    <>
      <Header />
      <main>
        <PageHero
          title="مشاريعنا"
          description="نفخر بتنفيذ أكثر من 500 مشروع ناجح في مختلف القطاعات السكنية والتجارية والصناعية والتعليمية"
          image="/images/hero/hero-3.jpg"
          slug="/projects"
          section="أعمالنا"
        />

        <section className="py-20">
          <div className="container mx-auto px-4">
            {/* Projects Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map((project) => (
                <article
                  key={project.slug}
                  className="group bg-card rounded-xl overflow-hidden border border-border hover:border-primary/50 transition-all hover:shadow-lg"
                >
                  <div className="relative bg-black">
                    {project.videoType === "youtube" ? (
                      <iframe
                        className="mx-auto block aspect-[9/16] w-full max-w-[203px] bg-black"
                        src={project.video}
                        title={`فيديو ${project.title}`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        className="block w-full h-auto max-h-[360px] object-contain"
                        controls
                        muted
                        playsInline
                        preload="metadata"
                        poster={project.image}
                      >
                        <source src={project.video} type="video/mp4" />
                        متصفحك لا يدعم تشغيل الفيديو.
                      </video>
                    )}
                    <div className="absolute top-4 right-4">
                      <span className="bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">
                        {project.type}
                      </span>
                    </div>
                  </div>
                  <div className="p-6">
                    <Link href={`/projects/${project.slug}`} className="block">
                      <h3 className="text-xl font-bold text-foreground mb-2 hover:text-primary transition-colors">
                        {project.title}
                      </h3>
                    </Link>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {project.description}
                    </p>
                    <Link href={`/projects/${project.slug}`} className="inline-block mt-4 text-primary text-sm font-medium">
                      مشاهدة المشروع
                    </Link>
                  </div>
                </article>
              ))}
            </div>

          </div>
        </section>
        <RelatedBlogArticles articles={relatedBlogArticles.projects} />
      </main>
      <PageEnd />
      <FloatingButtons />
    </>
  )
}

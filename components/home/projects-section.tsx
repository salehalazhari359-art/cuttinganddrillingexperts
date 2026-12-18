"use client"

import Link from "next/link"
import { useRef } from "react"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { projects } from "@/data/projects"

export function ProjectsSection() {
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({})

  const pauseOtherVideos = (currentVideo: HTMLVideoElement) => {
    Object.values(videoRefs.current).forEach((video) => {
      if (video && video !== currentVideo) {
        video.pause()
      }
    })
  }

  return (
    <section className="bg-secondary py-16 sm:py-20">
      <div className="container mx-auto px-4">
        <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
          <p className="mb-3 inline-flex rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm font-semibold text-[#ffc257]">
            من أرض الواقع
          </p>
          <h2 className="mb-4 text-2xl font-bold text-secondary-foreground sm:text-3xl md:text-4xl">
            مشاريع منجزة في جدة ومكة والطائف
          </h2>
          <p className="leading-relaxed text-secondary-foreground/75">
            نفخر بتنفيذ أكثر من 500 مشروع ناجح في جدة ومكة والطائف ومختلف القطاعات السكنية والتجارية والصناعية
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {projects.map((project) => (
            <div
              key={project.slug}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] shadow-[0_12px_30px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.09] hover:shadow-[0_20px_40px_rgba(0,0,0,0.2)]"
            >
              <div className="relative overflow-hidden bg-black">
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
                    ref={(video) => {
                      videoRefs.current[project.slug] = video
                    }}
                    className="block max-h-[360px] h-auto w-full object-contain"
                    controls
                    muted
                    playsInline
                    preload="none"
                    poster={project.image}
                    onPlay={(event) => pauseOtherVideos(event.currentTarget)}
                  >
                    <source src={project.video} type="video/mp4" />
                  </video>
                )}
                <div className="pointer-events-none absolute right-3 top-3 sm:right-4 sm:top-4">
                  <span className="rounded-full border border-white/15 bg-secondary/90 px-3 py-1 text-xs font-medium text-secondary-foreground shadow-lg backdrop-blur-sm">
                    {project.type}
                  </span>
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <Link href={`/projects/${project.slug}`} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <h3 className="mb-2 text-lg font-bold leading-snug text-secondary-foreground transition-colors group-hover:text-[#ffc257] sm:text-xl">
                    {project.title}
                  </h3>
                </Link>
                <p className="line-clamp-3 text-sm leading-7 text-secondary-foreground/70">
                  {project.description}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-secondary-foreground transition-colors hover:text-[#ffc257]"
                  >
                    مشاهدة المشروع
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <Link
                    href={project.articleUrl}
                    className="text-xs font-medium text-secondary-foreground/65 transition-colors hover:text-[#ffc257] sm:text-sm"
                  >
                    قراءة المقال
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center sm:mt-12">
          <Button size="lg" variant="outline" asChild className="w-full rounded-xl border-secondary-foreground/30 text-secondary-foreground hover:bg-secondary-foreground/10 sm:w-auto">
            <Link href="/projects" className="flex items-center justify-center gap-2">
              عرض جميع المشاريع
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

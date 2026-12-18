import Link from "next/link"
import Image from "next/image"
import { MapPin, PlayCircle } from "lucide-react"
import { projects } from "@/data/projects"

const cities = ["جدة", "مكة المكرمة", "الطائف"]

const latestProjects = [...projects]
  .sort(
    (a, b) =>
      new Date(b.videoPublishedAt).getTime() - new Date(a.videoPublishedAt).getTime(),
  )
  .slice(0, 3)

export function CoverageMapSection() {
  return (
    <section className="bg-muted/60 py-20">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-primary font-medium mb-2">آخر الفيديوهات</p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            أعمالنا الأخيرة في جدة ومكة والطائف
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            نستعرض أحدث مشاريعنا في قص وتخريم الخرسانة وفتح الكور من خلال فيديوهات تنفيذ حية من المواقع الفعلية.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {latestProjects.map((project, index) => (
                <Link
                  key={project.slug}
                  href={`/projects/${project.slug}`}
                  className={`group relative overflow-hidden rounded-xl border border-border bg-muted/20 transition-transform duration-200 hover:-translate-y-1 ${
                    index === 0 ? "md:col-span-2" : ""
                  }`}
                >
                  <div className="relative">
                    {project.videoType === "youtube" ? (
                      <Image
                        className={`object-cover ${
                          index === 0 ? "h-[260px] md:h-[320px]" : "h-[200px]"
                        }`}
                        src={project.image}
                        alt={project.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 66vw"
                      />
                    ) : (
                      <video
                        className={`block w-full object-cover ${
                          index === 0 ? "h-[260px] md:h-[320px]" : "h-[200px]"
                        }`}
                        muted
                        playsInline
                        preload="metadata"
                        poster={project.image}
                      >
                        <source src={project.video} type="video/mp4" />
                      </video>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                    <div className="absolute inset-0 flex items-center justify-center text-white/90 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      <PlayCircle className="h-12 w-12" />
                    </div>

                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-white/80">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{project.location}</span>
                      </div>
                      <h3 className="text-lg font-bold leading-snug">
                        {project.title}
                      </h3>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
            {cities.map((city) => (
              <a
                key={city}
                href={`https://www.google.com/maps/search/${encodeURIComponent(city)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-4 text-foreground hover:border-primary hover:text-primary transition-colors"
              >
                <MapPin className="w-5 h-5 text-primary flex-shrink-0" />
                <span className="font-medium">خدماتنا في {city}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
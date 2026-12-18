import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, CheckCircle, MapPin, Play, Wrench } from "lucide-react"
import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { projects } from "@/data/projects"
import { siteConfig } from "@/data/site"
import { Button } from "@/components/ui/button"
import { BreadcrumbTrail } from "@/components/shared/breadcrumb-trail"
import {
  createOrganizationSchema,
  createWebsiteSchema,
  generateBreadcrumb,
} from "@/lib/schemas"
import { buildPageKeywords, formatSeoTitle, getCityFromText } from "@/lib/seo"

export const dynamic = "force-static"
export const dynamicParams = false

interface ProjectPageProps {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }))
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params
  const project = projects.find((item) => item.slug === slug)
  const url = `${siteConfig.url}/projects/${slug}`

  if (!project) {
    return {
      title: formatSeoTitle("العمل غير موجود"),
      alternates: { canonical: url },
    }
  }

  const projectTitle = formatSeoTitle(`${project.title} | أعمالنا`)
  const cityName = getCityFromText(project.location)

  return {
    title: projectTitle,
    description: project.description,
    keywords: buildPageKeywords(project.title, cityName),
    alternates: { canonical: url },
    openGraph: {
      title: projectTitle,
      description: project.description,
      url,
      images: [{ url: encodeURI(`${siteConfig.url}${project.image}`), alt: project.title }],
      locale: "ar_SA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: projectTitle,
      description: project.description,
      images: [encodeURI(`${siteConfig.url}${project.image}`)],
    },
    other: {
      "geo.placename": cityName,
      "geo.region": "SA",
    },
  }
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params
  const project = projects.find((item) => item.slug === slug)

  if (!project) {
    notFound()
  }

  const projectUrl = `${siteConfig.url}/projects/${project.slug}`
  const cityName = getCityFromText(project.location)
  const projectSchema = {
    "@type": "Project",
    "@id": `${projectUrl}#project`,
    name: project.title,
    description: project.description,
    url: projectUrl,
    image: project.images.map((image) => new URL(image, siteConfig.url).toString()),
    location: {
      "@type": "Place",
      name: project.location,
    },
    author: { "@id": `${siteConfig.url}/#organization` },
    publisher: { "@id": `${siteConfig.url}/#organization` },
    keywords: buildPageKeywords(project.title, cityName),
    areaServed: createOrganizationSchema().areaServed,
  }
  const videoSchema = project.video
    ? {
        "@type": "VideoObject",
        name: `فيديو ${project.title}`,
        description: project.description,
        author: { "@id": `${siteConfig.url}/#organization` },
        publisher: { "@id": `${siteConfig.url}/#organization` },
        thumbnailUrl: new URL(project.image, siteConfig.url).toString(),
        uploadDate: project.videoPublishedAt,
        ...(project.videoType === "youtube"
          ? { embedUrl: project.video }
          : { contentUrl: new URL(project.video, siteConfig.url).toString() }),
      }
    : undefined
  const breadcrumbSchema = generateBreadcrumb(project.title, `/projects/${project.slug}`, "أعمالنا")

  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              createOrganizationSchema(),
              createWebsiteSchema(),
              projectSchema,
              ...(videoSchema ? [videoSchema] : []),
              breadcrumbSchema,
            ],
          }),
        }}
      />
      <main>
        <section className="relative min-h-[360px] md:h-[420px] flex items-center pt-20">
          <div className="absolute inset-0">
            <Image src={project.image} alt={project.title} fill className="object-cover" priority />
            <div className="absolute inset-0 bg-secondary/85" />
          </div>
          <div className="container mx-auto px-4 relative z-10 py-12 md:pt-16">
            <BreadcrumbTrail
              title={project.title}
              slug={`/projects/${project.slug}`}
              section="أعمالنا"
              includeSchema={false}
              className="mb-5 text-white/80"
            />
            <Link href="/projects" className="inline-flex items-center gap-2 text-primary mb-5 hover:gap-3 transition-all">
              <ArrowLeft className="w-4 h-4 rotate-180" />
              العودة إلى أعمالنا
            </Link>
            <span className="block text-primary text-sm font-medium mb-3">{project.type}</span>
            <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight">{project.title}</h1>
            <p className="text-lg text-white/80 leading-relaxed max-w-2xl">{project.description}</p>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="mb-12">
                <div className="flex items-center gap-2 mb-5">
                  <Play className="w-5 h-5 text-primary" />
                  <h2 className="text-2xl font-bold text-foreground">فيديو المشروع</h2>
                </div>
                {project.videoType === "youtube" ? (
                  <iframe
                    className="mx-auto block aspect-[9/16] w-full max-w-[366px] rounded-xl bg-secondary"
                    src={project.video}
                    title={`فيديو ${project.title}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                ) : (
                  <video
                    className="block w-full h-auto max-h-[650px] rounded-xl bg-secondary object-contain"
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
              </div>

              <div>
                <h2 className="text-2xl font-bold text-foreground mb-5">صور من المشروع</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {project.images.map((image, index) => (
                    <div key={image} className="relative aspect-[4/3] rounded-xl overflow-hidden">
                      <Image src={image} alt={`${project.title} - صورة ${index + 1}`} fill className="object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-center gap-3 mb-4">
                  <MapPin className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-bold text-foreground">معلومات المشروع</h2>
                </div>
                <dl className="space-y-4 text-sm">
                  <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
                    <dt className="text-muted-foreground">الموقع</dt>
                    <dd className="font-medium text-foreground text-left">{project.location}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-muted-foreground">نوع العمل</dt>
                    <dd className="font-medium text-foreground text-left">{project.workType}</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Wrench className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-bold text-foreground">تفاصيل التنفيذ</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">{project.details}</p>
              </div>
            </div>

            <div className="mt-10 rounded-xl bg-muted p-6 md:p-8">
              <h2 className="text-2xl font-bold text-foreground mb-5">نتائج العمل</h2>
              <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {project.results.map((result) => (
                  <li key={result} className="flex items-start gap-3 text-muted-foreground leading-relaxed">
                    <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                    <span>{result}</span>
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-7">
                <Link href={project.articleUrl}>اقرأ مقال {project.title}</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <PageEnd />
      <FloatingButtons />
    </>
  )
}
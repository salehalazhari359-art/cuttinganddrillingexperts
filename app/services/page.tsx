import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, CheckCircle, Phone } from "lucide-react"
import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { PageHero } from "@/components/shared/page-hero"
import { RelatedBlogArticles, relatedBlogArticles } from "@/components/shared/related-blog-articles"
import { Button } from "@/components/ui/button"
import { services } from "@/data/services"
import { siteConfig } from "@/data/site"
import {
  createOrganizationSchema,
  createWebsiteSchema,
  generateBreadcrumb,
} from "@/lib/schemas"
import { buildPageKeywords, formatSeoTitle } from "@/lib/seo"

export const metadata: Metadata = {
  title: formatSeoTitle("خدماتنا | خدمات قص وتخريم الخرسانة"),
  description: `نقدم خدمات قص وتخريم الخرسانة، فتح كور، قص بالماس، فتحات المصاعد، وجميع خدمات الخرسانة في ${siteConfig.serviceAreaText}`,
  keywords: buildPageKeywords("خدماتنا | خدمات قص وتخريم الخرسانة", "السعودية"),
  openGraph: {
    title: formatSeoTitle("خدماتنا | خدمات قص وتخريم الخرسانة"),
    description: `نقدم خدمات قص وتخريم الخرسانة، فتح كور، قص بالماس، فتحات المصاعد، وجميع خدمات الخرسانة في ${siteConfig.serviceAreaText}`,
    url: `${siteConfig.url}/services`,
    siteName: siteConfig.name,
    images: [
      {
        url: `${siteConfig.url}/images/hero/hero-2.jpg`,
        width: 1200,
        height: 630,
        alt: "خدمات قص وتخريم الخرسانة",
      },
    ],
    locale: "ar_SA",
    type: "website",
  },
  alternates: {
    canonical: `${siteConfig.url}/services`,
  },
  twitter: {
    card: "summary_large_image",
    title: formatSeoTitle("خدماتنا | خدمات قص وتخريم الخرسانة"),
    description: `نقدم خدمات قص وتخريم الخرسانة، فتح كور، قص بالماس، فتحات المصاعد، وجميع خدمات الخرسانة في ${siteConfig.serviceAreaText}`,
    images: [`${siteConfig.url}/images/hero/hero-2.jpg`],
  },
}

export default function ServicesPage() {
  const serviceSchemas = {
    "@context": "https://schema.org",
    "@graph": [
      createOrganizationSchema(),
      createWebsiteSchema(),
      ...services.map((service) => ({
        "@type": "Service",
        "@id": `${siteConfig.url}/services/${service.slug}#service`,
        name: service.title,
        description: service.description,
        url: `${siteConfig.url}/services/${service.slug}`,
        provider: { "@id": `${siteConfig.url}/#organization` },
        areaServed: createOrganizationSchema().areaServed,
        serviceType: service.title,
        author: { "@id": `${siteConfig.url}/#organization` },
        publisher: { "@id": `${siteConfig.url}/#organization` },
      })),
      generateBreadcrumb("الخدمات", "/services"),
    ],
  }

  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchemas) }}
      />
      <main>
        <PageHero
          title="خدماتنا"
          description="نقدم مجموعة متكاملة من خدمات قص وتخريم الخرسانة باستخدام أحدث المعدات والتقنيات العالمية"
          image="/images/hero/hero-2.jpg"
          slug="/services"
          section="الخدمات"
          includeBreadcrumbSchema={false}
        />

        <section className="bg-muted/40 py-14 sm:py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-10 max-w-3xl text-center sm:mb-14">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background px-4 py-1.5 text-sm font-semibold text-primary">
                <CheckCircle className="h-4 w-4 text-[#f5a623]" />
                حلول تناسب احتياج مشروعك
              </p>
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
                اختر الخدمة المناسبة لك
              </h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                من القص الدقيق إلى فتح الكور والتخريم، فريقنا جاهز لمساعدتك في
                تحديد طريقة التنفيذ المناسبة لموقعك.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {services.map((service) => (
                <Link
                  key={service.slug}
                  href={`/services/${service.slug}`}
                  className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_18px_40px_rgba(20,45,69,0.16)]"
                >
                  <div className="relative h-52 overflow-hidden sm:h-60">
                    <Image
                      src={service.image}
                      alt={service.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-secondary/95 via-secondary/15 to-transparent" />
                    <h3 className="absolute inset-x-5 bottom-5 text-lg font-bold leading-snug text-white sm:text-xl">
                      {service.title}
                    </h3>
                  </div>
                  <div className="p-5 sm:p-6">
                    <p className="line-clamp-3 min-h-[5.25rem] text-sm leading-7 text-muted-foreground">
                      {service.description}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm font-semibold text-primary">
                      <span>تفاصيل الخدمة</span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 transition-all duration-200 group-hover:-translate-x-1 group-hover:bg-primary group-hover:text-primary-foreground">
                        <ArrowLeft className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-12 flex flex-col items-center justify-between gap-5 rounded-2xl border border-primary/15 bg-gradient-to-l from-primary/10 via-card to-card p-6 shadow-sm sm:flex-row sm:p-8">
              <div className="text-center sm:text-right">
                <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                  محتار في اختيار الخدمة؟
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  أرسل لنا تفاصيل مشروعك ونساعدك في تحديد الحل الأنسب.
                </p>
              </div>
              <Button asChild className="w-full shrink-0 rounded-xl sm:w-auto">
                <a href={`tel:${siteConfig.phone}`} className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  اتصل بنا
                </a>
              </Button>
            </div>
          </div>
        </section>
        <RelatedBlogArticles articles={relatedBlogArticles.services} />
      </main>
      <PageEnd />
      <FloatingButtons />
    </>
  )
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { CheckCircle, ArrowLeft, Phone } from "lucide-react"
import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { RelatedBlogArticles, relatedBlogArticles } from "@/components/shared/related-blog-articles"
import { Button } from "@/components/ui/button"
import { services } from "@/data/services"
import { projects } from "@/data/projects"
import { siteConfig } from "@/data/site"
import { BreadcrumbTrail } from "@/components/shared/breadcrumb-trail"
import {
  createOrganizationSchema,
  createWebsiteSchema,
  generateBreadcrumb,
} from "@/lib/schemas"
import { buildPageKeywords, formatSeoTitle, getCityFromText } from "@/lib/seo"

interface ServicePageProps {
  params: Promise<{
    slug: string
  }>
}

export async function generateStaticParams() {
  return services.map((service) => ({
    slug: service.slug
  }))
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug } = await params
  const service = services.find((s) => s.slug === slug)
  const url = `${siteConfig.url}/services/${slug}`

  if (!service) {
    return {
      title: formatSeoTitle("الخدمة غير موجودة"),
      alternates: { canonical: url },
    }
  }

  const imageUrl = new URL(service.image, siteConfig.url).toString()
  const cityName = getCityFromText(`${service.title} ${service.description}`)

  return {
    title: formatSeoTitle(service.title),
    description: service.description,
    keywords: buildPageKeywords(service.title, cityName),
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: formatSeoTitle(service.title),
      description: service.description,
      url: url,
      siteName: siteConfig.name,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: service.title,
        },
      ],
      locale: "ar_SA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: formatSeoTitle(service.title),
      description: service.description,
      images: [imageUrl],
    },
    other: {
      "geo.placename": cityName,
      "geo.region": "SA",
    },
  }
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params
  const service = services.find((s) => s.slug === slug)

  if (!service) {
    notFound()
  }

  const relatedServices = services
    .filter((s) => s.slug !== slug)
    .slice(0, 3)
  const relatedArticles = relatedBlogArticles.serviceDetails[service.slug] ?? relatedBlogArticles.services
  const serviceImageUrl = new URL(service.image, siteConfig.url).toString()
  const serviceUrl = `${siteConfig.url}/services/${service.slug}`
  const cityName = getCityFromText(`${service.title} ${service.description}`)
  const breadcrumbSchema = generateBreadcrumb(service.title, `/services/${service.slug}`, "الخدمات")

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
              {
              "@type": "Service",
              "@id": `${serviceUrl}#service`,
              name: service.title,
              description: service.description,
              url: serviceUrl,
              image: {
                "@type": "ImageObject",
                contentUrl: serviceImageUrl,
                caption: service.title,
              },
              provider: {
                "@id": `${siteConfig.url}/#organization`,
              },
              areaServed: createOrganizationSchema().areaServed,
              serviceType: service.title,
              keywords: buildPageKeywords(service.title, cityName),
              author: { "@id": `${siteConfig.url}/#organization` },
              publisher: { "@id": `${siteConfig.url}/#organization` },
              },
              breadcrumbSchema,
            ],
          }),
        }}
      />
      <main>
        {/* Hero */}
        <section className="relative h-[450px] flex items-center pt-20">
          <div className="absolute inset-0">
            <Image
              src={service.image}
              alt={service.title}
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-secondary/85" />
          </div>
          <div className="container mx-auto px-4 relative z-10 pt-20">
            <div className="max-w-2xl">
              <BreadcrumbTrail
                title={service.title}
                slug={`/services/${service.slug}`}
                section="الخدمات"
                includeSchema={false}
                className="mb-4 text-white/80"
              />
              <Link
                href="/services"
                className="inline-flex items-center gap-2 text-primary mb-4 hover:gap-3 transition-all"
              >
                <ArrowLeft className="w-4 h-4 rotate-180" />
                <span>العودة للخدمات</span>
              </Link>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
                {service.title}
              </h1>
              <p className="text-lg text-white/80 leading-relaxed">
                {service.description}
              </p>
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
              {/* Main Content */}
              <div className="lg:col-span-2">
                <div className="prose prose-lg max-w-none">
                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    عن هذه الخدمة
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-8">
                    {service.fullDescription}
                  </p>

                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    متى تحتاج إلى {service.title.replace(/\s*-\s*.*$/, "")}
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    تظهر الحاجة إلى هذه الخدمة عند إنشاء فتحات أو تعديل مسارات أو تجهيز جدار أو أرضية أو بلاطة لاستضافة تمديد أو معدات جديدة. يبدأ العمل بفحص العنصر الخرساني وتحديد نوعه ومكانه وأبعاده ومدى التداخل مع التشطيبات أو المعدات القائمة. ويُفضّل إسناد التنفيذ إلى فريق يعرف طرق القص والتخريم الماسية ويستخدم أدوات مناسبة للجزء المستهدف، مع مراعاة سلامة المبنى والمنطقة المحيطة به. نطاق العمل يشمل جدة ومكة والطائف والمدينة المنورة والمناطق القريبة.
                  </p>

                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    مراحل التنفيذ
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    نحدد أولاً الغرض من الفتحة أو عملية القص ونراجع المخطط والقياسات ومكان التنفيذ، ثم نختبر المحيط ونضع نقاط التشغيل ومسار المعدات. بعدها نجهز منطقة العمل ونحدد طريقة القطع أو الكور الأنسب للسمك ونوع الخرسانة، وننفذ العمل بصورة محكومة لتقليل الاهتزاز والغبار قدر الإمكان. بعد الانتهاء، ننظف الفتحة أو خط القطع ونراجع الأبعاد وحواف العمل للتأكد من توافقها مع المتطلبات قبل تسليم الموقع للمرحلة التالية.
                  </p>

                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    المعدات والطرق المستخدمة
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    يستخدم التنفيذ كورًا ماسيًا للفتحات الدائرية، ومنشارًا جداريًا أو أرضيًا للعناصر المستقيمة، وسلكًا ماسيًا للأشكال والأحجام التي يصعب الوصول إليها بالطرق التقليدية عند الحاجة. اختيار الطريقة يعتمد على حجم العنصر ونوعه ودرجة التقييد حوله. فالكور مناسب للتمديدات والفتحات المركزة، والمنشار مناسب لفتح خطوط قص طويلة ودقيقة، والسلك الماسي مناسب للأجزاء الكبيرة أو المعقدة التي تحتاج مرونة في حركة القطع. يتم اختيار الأدوات والمستلزمات بحسب حالة الموقع وليس بصورة موحدة لجميع المشاريع.
                  </p>

                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    العوامل المؤثرة على التكلفة
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-8">
                    تتحدد متطلبات التكلفة بحسب حجم نطاق العمل ونوع الخرسانة وسمك العنصر وموقع الفتحة أو خط القطع وسهولة الوصول للمعدات ووجود التشطيبات أو العوائق في المحيط وحجم التجهيزات اللازمة للحفاظ على نظافة الموقع. إضافة إلى ذلك تؤثر مواصفات الدقة المطلوبة وتسلسل مراحل البناء والاختبارات أو المتابعة التي يطلبها المشروع في خطة التنفيذ. يُنصح بإرسال وصف الموقع وحجم العمل المطلوب وتفاصيل الأبعاد للتقييم قبل البدء دون افتراضات ثابتة.
                  </p>

                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    أسئلة شائعة
                  </h2>
                  <div className="space-y-5 mb-10">
                    {[
                      ["هل يمكن تنفيذ العمل داخل مبنى قائم؟", "نعم، يبدأ التنفيذ بمراجعة الموقع وتحديد مسار العمل ووسائل الحماية اللازمة لتقليل أثر الاهتزاز والغبار وحماية الأجزاء المجاورة."],
                      ["هل يلزم رسم الفتحة أو توضيح مقاسها؟", "يساعد تحديد مقاس الفتحة وموقعها والمخطط أو القياس الحالي على تنفيذ العمل بدقة أكبر والتأكد من توافقه مع التمديدات أو المعدات."],
                      ["هل يسبب القص تكسيرًا حول الحواف؟", "يقل أثر التكسير عند استخدام طريقة مناسبة وكور أو منشار ماسي مضبوط، مع تثبيت النقاط وإجراء القطع وفق خطة مدروسة."],
                      ["كيف يتم التعامل مع المناطق الحساسة؟", "يتم تحديد المحيط ومراجعة المسارات والمعدات القريبة ووضع ترتيب عمل يحافظ قدر الإمكان على سلامة التشطيبات والعناصر المجاورة."],
                      ["هل تختلف طريقة التنفيذ باختلاف الخرسانة؟", "نعم، تؤثر سماكة العنصر ونوع الخرسانة وحالة المبنى في اختيار الأداة وطريقة القطع أو التخريم."],
                      ["كيف أتواصل لتحديد الخدمة؟", "يمكن الاتصال بنا وذكر نوع الخدمه والموقع وحجم الفتحة أو القطع والأبعاد المتاحة لتحديد الخطوة التالية."],
                    ].map(([question, answer]) => (
                      <div key={question} className="rounded-xl border border-border bg-card p-5">
                        <h3 className="mb-2 font-bold text-foreground">{question}</h3>
                        <p className="text-muted-foreground leading-relaxed">{answer}</p>
                      </div>
                    ))}
                  </div>

                  <h2 className="text-2xl font-bold text-foreground mb-6">
                    مشاريع ذات صلة
                  </h2>
                  <div className="grid gap-3 mb-10 sm:grid-cols-2 lg:grid-cols-3">
                    {[...projects]
                      .filter((project) => /جدة|مكة|الطائف|المدينة/.test(project.title))
                      .sort((a, b) => a.slug.localeCompare(b.slug, "ar"))
                      .slice(0, 3)
                      .map((project) => (
                        <Link
                          key={project.slug}
                          href={`/projects/${project.slug}`}
                          className="rounded-xl border border-border bg-card p-4 text-sm font-bold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                        >
                          {project.title}
                        </Link>
                      ))}
                  </div>

                  {/* Benefits */}
                  <h3 className="text-xl font-bold text-foreground mb-4">
                    مميزات الخدمة
                  </h3>
                  <ul className="space-y-3 mb-8">
                    {service.benefits.map((benefit, index) => (
                      <li key={index} className="flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                        <span className="text-foreground">{benefit}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Work Images */}
                  <h3 className="text-xl font-bold text-foreground mb-4">
                    نماذج من أعمالنا
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {service.workImages?.map((imageUrl, index) => (
                      <div key={index} className="relative h-64 rounded-xl overflow-hidden">
                        <Image
                          src={imageUrl}
                          alt={`${service.title} - نموذج ${index + 1}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div>
                {/* CTA Card */}
                <div className="bg-primary rounded-xl p-6 text-primary-foreground mb-8">
                  <h3 className="text-xl font-bold mb-3">
                    احصل على عرض سعر
                  </h3>
                  <p className="text-primary-foreground/80 text-sm mb-6">
                    تواصل معنا الآن للحصول على عرض سعر مجاني واستشارة فنية
                  </p>
                  <div className="space-y-3">
                    <Button
                      variant="secondary"
                      className="w-full"
                      asChild
                    >
                      <Link href="/contact#contact-form">
                        احصل على عرض سعر
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full"
                      asChild
                    >
                      <a
                        href={`https://wa.me/${siteConfig.whatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2"
                      >
                        <Image src="/images/whatsapp-logo.png" alt="واتساب" width={20} height={20} className="w-5 h-5" />
                        واتساب
                      </a>
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
                      asChild
                    >
                      <a
                        href={`tel:${siteConfig.phone}`}
                        className="flex items-center justify-center gap-2"
                      >
                        <Phone className="w-5 h-5" />
                        اتصل الآن
                      </a>
                    </Button>
                  </div>
                </div>

                {/* Related Services */}
                <div className="bg-muted rounded-xl p-6">
                  <h3 className="text-lg font-bold text-foreground mb-4">
                    خدمات ذات صلة
                  </h3>
                  <div className="space-y-4">
                    {relatedServices.map((relatedService) => (
                      <Link
                        key={relatedService.slug}
                        href={`/services/${relatedService.slug}`}
                        className="flex items-center gap-3 group"
                      >
                        <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                          <Image
                            src={relatedService.image}
                            alt={relatedService.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-foreground group-hover:text-primary transition-colors">
                            {relatedService.title}
                          </h4>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <RelatedBlogArticles articles={relatedArticles} />
      </main>
      <PageEnd />
      <FloatingButtons />
    </>
  )
}

import Link from "next/link"
import { ArrowDown, ClipboardCheck, MessageSquareText, Star } from "lucide-react"
import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { ReviewsSection } from "@/components/reviews/reviews-section"
import { PageHero } from "@/components/shared/page-hero"
import { RelatedBlogArticles, relatedBlogArticles } from "@/components/shared/related-blog-articles"
import { createPageMetadata } from "@/lib/seo"

export const metadata = createPageMetadata({
  title: "تقييمات العملاء | خبراء القص والتخريم",
  description: "اقرأ تقييمات العملاء حول خدمات قص وتخريم الخرسانة، وتعرّف على خطوات اعتماد التقييمات وكيفية مشاركة تجربتك.",
  path: "/reviews",
  image: "/images/hero/hero-3.jpg",
})

export default function ReviewsPage() {
  return (
    <>
      <Header />
      <main>
        <PageHero
          title="تقييمات العملاء"
          description="اطلع على آراء العملاء في خدماتنا، وشارك تجربتك لمساعدة الآخرين على اختيار الخدمة المناسبة."
          slug="/reviews"
        />
        <section className="bg-muted/40 py-12 sm:py-16">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-8 max-w-3xl text-center">
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
                دليلك لقراءة التقييمات ومشاركتها
              </h2>
              <p className="mt-3 leading-7 text-muted-foreground">
                نعرض التقييمات التي اعتمدتها الإدارة، ويُحتسب متوسط النجوم من
                التقييمات المنشورة فقط.
              </p>
            </div>
            <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-3">
              <article className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <Star className="mb-4 h-6 w-6 fill-amber-400 text-amber-400" aria-hidden="true" />
                <h3 className="font-bold text-foreground">ما الذي يمكنك تقييمه؟</h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  شارك رأيك في جودة التنفيذ، الالتزام بالموعد، التواصل، وتجربتك
                  العامة مع الخدمة.
                </p>
              </article>
              <article className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <MessageSquareText className="mb-4 h-6 w-6 text-primary" aria-hidden="true" />
                <h3 className="font-bold text-foreground">اكتب تفاصيل مفيدة</h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  اذكر نوع الخدمة والمدينة وأبرز ما أعجبك أو ما يمكن تحسينه،
                  دون إضافة معلومات شخصية حساسة.
                </p>
              </article>
              <article className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <ClipboardCheck className="mb-4 h-6 w-6 text-primary" aria-hidden="true" />
                <h3 className="font-bold text-foreground">مراجعة قبل النشر</h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  يُرسل تقييمك للمراجعة أولاً، ثم يظهر في الصفحة بعد اعتماده.
                  لن يظهر التقييم المعلّق للعامة.
                </p>
              </article>
            </div>
            <div className="mt-7 text-center">
              <Link
                href="#review-form"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                شاركنا تقييمك
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
        <ReviewsSection />
        <RelatedBlogArticles articles={relatedBlogArticles.reviews} />
      </main>
      <PageEnd />
      <FloatingButtons />
    </>
  )
}

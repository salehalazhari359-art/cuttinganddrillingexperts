import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { PageHero } from "@/components/shared/page-hero"
import { siteConfig } from "@/data/site"
import { createPageMetadata } from "@/lib/seo"

export const metadata = createPageMetadata({
  title: "سياسة الخصوصية",
  description: "تعرف على كيفية تعامل خبراء القص والتخريم مع بيانات التواصل والتقييمات واستخدام الموقع.",
  path: "/privacy",
  image: "/images/hero/hero-1.jpg",
})

const sections = [
  {
    title: "البيانات التي قد نجمعها",
    paragraphs: [
      "عند إرسال نموذج التواصل، قد نطلب الاسم ورقم الهاتف والخدمة المطلوبة وتفاصيل الرسالة حتى نتمكن من الرد على استفسارك.",
      "عند إرسال تقييم، قد نعالج الاسم والتقييم والتعليق الذي تختار إرساله. لا يُنشر التقييم إلا بعد مراجعته واعتماده.",
      "قد تُجمع بيانات تقنية أساسية عن استخدام الموقع لأغراض التشغيل وقياس الأداء وتحسين تجربة الاستخدام.",
    ],
  },
  {
    title: "كيف نستخدم البيانات",
    paragraphs: [
      "نستخدم البيانات للرد على الاستفسارات، وتنسيق طلبات الخدمات، وتقديم المعلومات المتعلقة بالمشروع، وإدارة التقييمات، وتحسين الموقع.",
      "لا نطلب منك إرسال كلمات مرور أو بيانات بطاقات الدفع أو معلومات حساسة عبر نماذج الموقع.",
    ],
  },
  {
    title: "مشاركة البيانات ومقدمو الخدمات",
    paragraphs: [
      "لا نبيع بياناتك الشخصية. قد تُعالج البيانات لدى مزودي الخدمات التقنية اللازمة لتشغيل الموقع أو النماذج أو التحليلات، مثل Firebase وGoogle وVercel، وفق الخدمات المستخدمة.",
      "قد تغادر الموقع عند فتح روابط خارجية مثل خرائط Google أو تطبيقات التواصل. تخضع هذه المواقع لسياسات الخصوصية الخاصة بها.",
    ],
  },
  {
    title: "الاحتفاظ بالبيانات وحمايتها",
    paragraphs: [
      "نحتفظ بالبيانات للمدة اللازمة للرد على الطلبات وإدارة الخدمات والتقييمات، أو للوفاء بالالتزامات النظامية عند انطباقها. ونتخذ تدابير مناسبة للحد من الوصول غير المصرح به، مع العلم أن نقل البيانات عبر الإنترنت لا يمكن ضمان أمانه بصورة مطلقة.",
    ],
  },
  {
    title: "خياراتك والتواصل معنا",
    paragraphs: [
      "للاستفسار عن بياناتك أو طلب تصحيحها أو حذفها حيثما أمكن، تواصل معنا عبر البريد الإلكتروني أو الهاتف الموضحين أدناه. قد نحتاج إلى التحقق من هويتك قبل تنفيذ الطلب.",
    ],
  },
]

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main>
        <PageHero
          title="سياسة الخصوصية"
          description="نوضح هنا البيانات التي نتعامل معها وكيفية استخدامها عند زيارتك للموقع أو تواصلك معنا."
          slug="/privacy"
        />
        <section className="bg-muted/40 py-12 sm:py-16">
          <div className="container mx-auto max-w-4xl px-4">
            <div className="mb-6 rounded-2xl border border-primary/15 bg-card p-5 text-sm leading-7 text-muted-foreground shadow-sm sm:p-6">
              آخر تحديث: 13 أكتوبر 2026. باستخدامك للموقع، فإنك تطّلع على
              الممارسات الموضحة في هذه السياسة.
            </div>
            <div className="space-y-5">
              {sections.map((section, index) => (
                <article
                  key={section.title}
                  className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7"
                >
                  <h2 className="mb-3 flex items-center gap-3 text-lg font-bold text-foreground sm:text-xl">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm text-primary">
                      {index + 1}
                    </span>
                    {section.title}
                  </h2>
                  <div className="space-y-3 text-sm leading-8 text-muted-foreground sm:text-base">
                    {section.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <div className="mt-6 rounded-2xl bg-secondary p-5 text-secondary-foreground sm:p-6">
              <h2 className="font-bold">بيانات التواصل</h2>
              <p className="mt-2 text-sm text-secondary-foreground/80">
                البريد: {siteConfig.email}
              </p>
              <p className="mt-1 text-sm text-secondary-foreground/80">
                الهاتف: <span dir="ltr">{siteConfig.phone}</span>
              </p>
            </div>
          </div>
        </section>
      </main>
      <PageEnd />
      <FloatingButtons />
    </>
  )
}

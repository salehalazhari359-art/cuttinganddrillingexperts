import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { PageHero } from "@/components/shared/page-hero"
import { siteConfig } from "@/data/site"
import { createPageMetadata } from "@/lib/seo"

export const metadata = createPageMetadata({
  title: "الشروط والأحكام",
  description: "الشروط العامة لاستخدام موقع خبراء القص والتخريم وطلب خدمات قص وتخريم الخرسانة.",
  path: "/terms",
  image: "/images/hero/hero-2.jpg",
})

const sections = [
  {
    title: "استخدام الموقع",
    body: "يُتاح الموقع للتعريف بالخدمات وتسهيل التواصل. يرجى تقديم معلومات صحيحة ومحدثة عند إرسال استفسار، وعدم استخدام الموقع بطريقة تخالف الأنظمة أو تضر بالموقع أو مستخدميه.",
  },
  {
    title: "الاستفسارات وعروض الأسعار",
    body: "المعلومات المنشورة وصف عام للخدمات ولا تُعد عرض سعر ملزمًا. يتحدد السعر ونطاق العمل والموعد بعد مراجعة تفاصيل المشروع، وقد يتطلب الأمر معاينة الموقع. ولا يبدأ تنفيذ أي عمل إلا بعد الاتفاق على تفاصيله وتكاليفه.",
  },
  {
    title: "سلامة الموقع والتصاريح",
    body: "على العميل توضيح طبيعة الموقع والخدمات أو التمديدات المعروفة وتوفير إمكانية الوصول المتفق عليها. يجب الحصول على موافقات مالك العقار والتصاريح اللازمة قبل التنفيذ. وأي عمل قد يؤثر في عنصر إنشائي يتطلب مراجعة واعتماد المختص الإنشائي قبل البدء.",
  },
  {
    title: "التغييرات والظروف غير المتوقعة",
    body: "إذا اختلفت ظروف الموقع أو نطاق العمل الفعلي عن المعلومات المقدمة، فقد يلزم تعديل طريقة التنفيذ أو التكلفة أو الموعد. يتم توضيح أي تغيير جوهري والاتفاق عليه قبل تنفيذ الأعمال الإضافية.",
  },
  {
    title: "المحتوى والروابط الخارجية",
    body: "تُقدَّم معلومات الموقع كما هي لأغراض التعريف، وقد تتغير تفاصيل الخدمات بمرور الوقت. الروابط إلى مواقع أو خدمات خارجية متاحة للتسهيل ولا تعني تحكمنا في محتواها أو اعتمادنا لشروطها.",
  },
  {
    title: "التواصل والتحديثات",
    body: "قد نحدّث هذه الشروط عند الحاجة، ويُذكر تاريخ آخر تحديث في الصفحة. للاستفسار عن هذه الشروط أو الخدمات، تواصل معنا عبر الهاتف أو البريد الإلكتروني.",
  },
]

export default function TermsPage() {
  return (
    <>
      <Header />
      <main>
        <PageHero
          title="الشروط والأحكام"
          description="يرجى قراءة الشروط العامة لاستخدام الموقع وطلب الخدمات."
          slug="/terms"
        />
        <section className="bg-muted/40 py-12 sm:py-16">
          <div className="container mx-auto max-w-4xl px-4">
            <p className="mb-6 rounded-2xl border border-primary/15 bg-card p-5 text-sm leading-7 text-muted-foreground shadow-sm sm:p-6">
              آخر تحديث: 13 أكتوبر 2026. باستخدام الموقع أو التواصل لطلب إحدى
              الخدمات، فإنك توافق على الشروط العامة التالية.
            </p>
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
                  <p className="text-sm leading-8 text-muted-foreground sm:text-base">
                    {section.body}
                  </p>
                </article>
              ))}
            </div>
            <div className="mt-6 rounded-2xl bg-secondary p-5 text-secondary-foreground sm:p-6">
              <h2 className="font-bold">للتواصل</h2>
              <p className="mt-2 text-sm text-secondary-foreground/80">
                {siteConfig.email} · <span dir="ltr">{siteConfig.phone}</span>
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

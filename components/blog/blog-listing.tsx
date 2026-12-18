import Script from "next/script"

import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { PageHero } from "@/components/shared/page-hero"
import { BlogPostsPaginationContent } from "@/components/blog/blog-post-pagination"
import { siteConfig } from "@/data/site"

export type BlogListingPost = {
  slug: string
  title: string
  image: string
  date: string
  description: string
}

export function BlogListing({
  pagePosts,
  pageNumber,
  totalPages,
}: {
  pagePosts: BlogListingPost[]
  pageNumber: number
  totalPages: number
}) {
  return (
    <>
      <Header />

      <main>

        {/* =================================================
            HERO
        ================================================= */}

        <PageHero
          title="مدونة قص وتخريم الخرسانة في السعودية"
          breadcrumbTitle="المدونة"
          description="مقالات ونصائح متخصصة في قص الخرسانة المسلحة، تخريم الخرسانة، فتح الكور، قص الجدران والأسقف والأرضيات، وأعمال التكييف والسباكة والكهرباء في المملكة العربية السعودية."
          image="/images/hero/hero-4.jpg"
          slug="/blog"
          section="المدونة"
        />

        {/* =================================================
            INTRO
        ================================================= */}

        <section className="py-20">

          <div className="container mx-auto px-4">

            <div className="max-w-5xl mx-auto text-center mb-16">

              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                مدونة قص وتخريم الخرسانة في السعودية
              </h2>

              <p className="text-muted-foreground leading-8 text-base md:text-lg">
                تقدم مدونة
                <strong className="text-foreground">
                  {" "}خبراء القص والتخريم
                </strong>
                {" "}
                معلومات متخصصة حول
                <strong className="text-foreground">
                  {" "}قص وتخريم الخرسانة في السعودية
                </strong>
                ، بما يشمل قص الخرسانة المسلحة، تخريم الخرسانة بالكور
                درل، قص الجدران والأسقف والأرضيات، فتحات المصاعد، وفتحات
                التكييف والسباكة والكهرباء في مختلف المشاريع السكنية
                والتجارية والصناعية.
              </p>

              <p className="text-muted-foreground leading-8 text-base md:text-lg mt-5">
                نهدف إلى دعم العملاء الباحثين عن حلول دقيقة وآمنة لقص
                الخرسانة وتخريمها في المملكة، مع شرح معدات التنفيذ، أساليب
                الاختيار المناسبة لكل مشروع، وكذلك العوامل المؤثرة في
                التكلفة والأسعار، مع التركيز على الأداء العالي والسلامة
                أثناء التنفيذ.
              </p>

              {/* =================================================
                  OFFER
              ================================================= */}

              <div className="mt-8 rounded-2xl border border-primary/20 bg-primary/10 p-5 md:p-6 shadow-sm">
                <div className="flex flex-col items-center gap-3 text-center">
                  <span className="text-xl md:text-2xl font-black text-primary">
                    استفد من عروض خبراء القص والتخريم!
                  </span>

                  <p className="text-base md:text-lg text-foreground">
                    خصم <strong className="text-primary">10%</strong> على خدمات قص وتخريم الخرسانة وفق شروط العرض.
                  </p>

                  <p className="text-sm md:text-base text-muted-foreground max-w-2xl">
                    اتصل الآن للاستفسار عن الخدمات والعرض ومعرفة إمكانية تنفيذ الخدمة في مدينتك.
                  </p>

                  <a
                    href={`tel:${siteConfig.phone}`}
                    dir="ltr"
                    className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-base font-bold text-primary-foreground transition hover:bg-primary/90"
                    aria-label={`الاتصال بخبراء القص والتخريم على الرقم +${siteConfig.phone}`}
                  >
                    اتصل الآن: {siteConfig.phone}
                  </a>
                </div>
              </div>

              {/* =================================================
                  LIVE SAUDI DATE & TIME
              ================================================= */}

              <div className="mt-8 flex justify-center">

                <div className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-sm px-6 py-5 text-center">

                  <div className="text-sm font-medium text-muted-foreground mb-2">
                    🇸🇦 الوقت والتاريخ الآن في السعودية
                  </div>

                  <div
                    id="saudi-date"
                    className="text-base md:text-lg font-semibold text-foreground"
                    dir="rtl"
                  >
                    جاري تحميل التاريخ...
                  </div>

                  <div
                    id="saudi-time"
                    className="mt-2 text-3xl md:text-4xl font-black text-primary tabular-nums"
                    dir="ltr"
                  >
                    --:--:--
                  </div>

                  <div className="mt-2 text-xs text-muted-foreground">
                    بتوقيت المملكة العربية السعودية
                  </div>

                </div>

              </div>

              {/* =================================================
                  LIVE CLOCK SCRIPT
              ================================================= */}

              <Script
                id="saudi-live-clock"
                strategy="afterInteractive"
              >
                {`
                  (() => {
                    const dateElement =
                      document.getElementById("saudi-date");

                    const timeElement =
                      document.getElementById("saudi-time");

                    function updateSaudiClock() {
                      const now = new Date();

                      const dateFormatter =
                        new Intl.DateTimeFormat("ar-SA", {
                          timeZone: "Asia/Riyadh",
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric"
                        });

                      const timeFormatter =
                        new Intl.DateTimeFormat("ar-SA", {
                          timeZone: "Asia/Riyadh",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          hour12: true
                        });

                      if (dateElement) {
                        dateElement.textContent =
                          dateFormatter.format(now);
                      }

                      if (timeElement) {
                        timeElement.textContent =
                          timeFormatter.format(now);
                      }
                    }

                    updateSaudiClock();

                    setInterval(
                      updateSaudiClock,
                      1000
                    );
                  })();
                `}
              </Script>

            </div>

            {/* =================================================
                BLOG GRID
            ================================================= */}

            <BlogPostsPaginationContent
              posts={pagePosts}
              page={pageNumber}
              totalPages={totalPages}
            />

            {/* =================================================
                MAIN SEO CONTENT
            ================================================= */}

            <div className="max-w-5xl mx-auto mt-20">

              <div className="bg-card border border-border rounded-2xl p-6 md:p-10">

                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
                  خدمات قص وتخريم الخرسانة في السعودية
                </h2>

                <p className="text-muted-foreground leading-8">
                  تعد خدمات قص وتخريم الخرسانة من الأعمال الأساسية في
                  مشاريع البناء والترميم والتطوير في المملكة العربية السعودية.
                  وتشمل الخدمة قص الخرسانة المسلحة، قص الجدران والأسقف والأرضيات،
                  بالإضافة إلى تخريم الخرسانة وتنفيذ الفتحات المطلوبة
                  لتمديدات التكييف والسباكة والكهرباء.
                </p>

                <p className="text-muted-foreground leading-8 mt-5">
                  يعتمد تنفيذ العمل على طبيعة الخرسانة وسمكها ومكان
                  القص أو التخريم ومتطلبات المشروع. لذلك يتم اختيار
                  معدات وتقنيات مناسبة مثل المنشار الماسي والكور درل
                  للوصول إلى نتيجة دقيقة ومناسبة لطبيعة العمل، مع مراعاة
                  السلامة والتخطيط المسبق في الموقع.
                </p>

                {/* =================================================
                    SERVICES
                ================================================= */}

                <h3 className="text-xl md:text-2xl font-bold text-foreground mt-10 mb-5">
                  أهم خدمات قص وتخريم الخرسانة في السعودية
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

                  {[
                    "قص الخرسانة المسلحة",
                    "تخريم الخرسانة",
                    "تخريم الكور درل",
                    "قص الجدران الخرسانية",
                    "قص الأسقف الخرسانية",
                    "قص الأرضيات الخرسانية",
                    "قص الأعمدة والكمرات",
                    "فتح فتحات التكييف",
                    "فتح فتحات السباكة",
                    "فتح فتحات الكهرباء",
                    "فتح فتحات المصاعد",
                    "القص بالمنشار الماسي",
                  ].map((service) => (

                    <div
                      key={service}
                      className="rounded-xl border border-border bg-muted/30 p-4 text-center"
                    >

                      <span className="text-sm font-medium text-foreground">
                        {service}
                      </span>

                    </div>

                  ))}

                </div>

                {/* =================================================
                    WHY PROFESSIONAL CUTTING
                ================================================= */}

                <div className="mt-12">

                  <h3 className="text-xl md:text-2xl font-bold text-foreground mb-5">
                    لماذا تحتاج إلى متخصص في قص وتخريم الخرسانة؟
                  </h3>

                  <p className="text-muted-foreground leading-8">
                    يساعد تنفيذ أعمال قص وتخريم الخرسانة بواسطة فنيين
                    متخصصين على اختيار طريقة العمل المناسبة حسب طبيعة
                    الموقع ونوع الخرسانة. كما تساعد معدات القص والتخريم
                    المناسبة على تنفيذ الفتحات والقصات المطلوبة بدقة
                    وتقليل التأثير على المناطق المحيطة بمكان العمل.
                  </p>

                </div>

                {/* =================================================
                    LOCATIONS
                ================================================= */}

                <div className="mt-12">

                  <h3 className="text-xl md:text-2xl font-bold text-foreground mb-5">
                    أمثلة على المشاريع الشائعة في المملكة العربية السعودية
                  </h3>

                  <p className="text-muted-foreground leading-8 mb-5">
                    تقدم المدونة محتوىً إرشاديًا ومعلوماتيًا حول مشاريع
                    قص وتخريم الخرسانة الشائعة في جدة، مكة المكرمة،
                    والطائف، مع التركيز على أساليب التنفيذ والمواد
                    والمعدات والاعتبارات الهندسية ذات العلاقة.
                  </p>

                  <div className="flex flex-wrap gap-3">

                    {[
                      "جدة",
                      "مكة المكرمة",
                      "الطائف",
                      "مشاريع السكنية",
                      "المشاريع التجارية",
                      "التمديدات الهندسية",
                    ].map((item) => (

                      <span
                        key={item}
                        className="px-4 py-2 rounded-full bg-muted text-muted-foreground text-sm"
                      >
                        {item}
                      </span>

                    ))}

                  </div>

                </div>

                {/* =================================================
                    SAUDI COVERAGE
                ================================================= */}

                <div className="mt-12">

                  <h3 className="text-xl md:text-2xl font-bold text-foreground mb-5">
                    مواضيع المدونة في السعودية
                  </h3>

                  <p className="text-muted-foreground leading-8">
                    تغطي المدونة موضوعات شائعة في مجال قص وتخريم الخرسانة
                    في المملكة العربية السعودية، مثل قص الجدران والأسقف
                    والأرضيات، فتح الكور، أعمال التهوية والتكييف، السلامة،
                    ومعايير اختيار المعدات وتقدير التكلفة.
                  </p>

                  <div className="flex flex-wrap gap-3 mt-5">

                    {[
                      "قص الجدران",
                      "قص الأسقف",
                      "قص الأرضيات",
                      "فتح الكور",
                      "فتحات المصاعد",
                      "أسعار القص",
                      "السلامة",
                      "معدات القص",
                      "تخريم الخرسانة",
                    ].map((topic) => (

                      <span
                        key={topic}
                        className="px-4 py-2 rounded-full bg-muted text-muted-foreground text-sm"
                      >
                        {topic}
                      </span>

                    ))}

                  </div>

                </div>

                {/* =================================================
                    CTA
                ================================================= */}

                <div className="mt-12 text-center border-t border-border pt-8">

                  <h3 className="text-xl md:text-2xl font-bold text-foreground">
                    تحتاج إلى خبرة أو استشارة في قص وتخريم الخرسانة؟
                  </h3>

                  <p className="text-muted-foreground mt-3">
                    تواصل مع خبراء القص والتخريم للاستفسار عن الخدمة
                    وتحديد الطريق الأنسب للمشروع، مع خصم 10% وفق شروط العرض.
                  </p>

                  <a
                    href={`tel:${siteConfig.phone}`}
                    dir="ltr"
                    className="inline-flex items-center justify-center mt-5 px-8 py-3 rounded-lg bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity"
                    aria-label="الاتصال بخبراء القص والتخريم"
                  >
                    {siteConfig.phone}
                  </a>

                </div>

              </div>

            </div>

          </div>

        </section>

      </main>

      <PageEnd />

      <FloatingButtons />

    </>
  )
}

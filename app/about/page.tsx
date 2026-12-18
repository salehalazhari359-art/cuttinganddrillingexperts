import Image from "next/image"
import { CheckCircle, Target, Eye, Award, Users, Wrench, Shield, Clock } from "lucide-react"
import { Header } from "@/components/layout/header"
import { PageEnd } from "@/components/layout/page-end"
import { FloatingButtons } from "@/components/layout/floating-buttons"
import { PageHero } from "@/components/shared/page-hero"
import { CTASection } from "@/components/home/cta-section"
import { AnimatedCounter } from "@/components/shared/animated-counter"
import { RelatedBlogArticles, relatedBlogArticles } from "@/components/shared/related-blog-articles"
import { createPageMetadata } from "@/lib/seo"
import { siteConfig } from "@/data/site"

export const metadata = createPageMetadata({
  title: "من نحن | خبراء القص والتخريم | اتصل الآن 0565883781",
  description: "تعرف على شركة خبراء القص والتخريم بخبرة أكثر من 18 عاماً في قص وتخريم الخرسانة في السعودية. اتصل الآن 0565883781 واحصل على خصم خاص لفترة محدودة. زور موقعنا cuttinganddrillingexperts.com",
  path: "/about",
  image: "/images/about-hero.jpg",
})

const values = [
  {
    icon: Award,
    title: "الجودة",
    description: "نلتزم بأعلى معايير الجودة في جميع أعمالنا"
  },
  {
    icon: Shield,
    title: "السلامة",
    description: "سلامة فريقنا وعملائنا أولوية قصوى"
  },
  {
    icon: Clock,
    title: "الالتزام",
    description: "نلتزم بالمواعيد ونحرص على سرعة التنفيذ"
  },
  {
    icon: Users,
    title: "الاحترافية",
    description: "فريق متخصص ومدرب على أعلى مستوى"
  }
]

const stats = [
  { value: siteConfig.stats.projects, suffix: "+", label: "مشروع منجز" },
  { value: 18, suffix: "+", label: "سنة خبرة" },
  { value: 50, suffix: "+", label: "عميل راضي" },
  { value: 24, suffix: "/7", label: "خدمة متواصلة" }
]

export default function AboutPage() {
  return (
    <>
      <Header />
      <main>
        <PageHero
          title="من نحن"
          description="تعرف على شركة خبراء القص والتخريم بالسعودية وخبرتنا في مجال خدمات الخرسانة"
          image="/images/about-hero.jpg"
          slug="/about"
        />

        {/* About Content */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              
              {/* Image */}
              <div className="relative">
                <div className="relative h-[500px] rounded-2xl overflow-hidden">
                  <Image
                    src="/images/about-main.jpg"
                    alt="فريق خبراء القص والتخريم"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="absolute -bottom-6 -left-6 bg-primary text-primary-foreground p-6 rounded-xl shadow-xl">
                  <p className="text-4xl font-bold">
                    <AnimatedCounter value={18} suffix="+" />
                  </p>
                  <p className="text-sm">سنة خبرة</p>
                </div>
              </div>

              {/* Content */}
              <div>
                <p className="text-primary font-medium mb-2">من نحن</p>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                  شركة رائدة في خدمات قص وتخريم الخرسانة
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  نحن شركة خبراء القص والتخريم، تأسست منذ أكثر من 18 عاماً لتقديم خدمات قص وتخريم الخرسانة في المملكة العربية السعودية. نفخر بكوننا من الشركات الرائدة في هذا المجال، حيث نجمع بين الخبرة الطويلة والتقنيات الحديثة لتقديم أفضل الخدمات لعملائنا.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-8">
                  يعمل لدينا فريق متخصص من الفنيين المدربين على أعلى مستوى، ونستخدم أحدث المعدات والتقنيات العالمية لضمان جودة العمل والالتزام بمعايير السلامة الدولية.
                </p>

                {/* Features */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-primary" />
                    <span className="text-foreground">معدات حديثة</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-primary" />
                    <span className="text-foreground">فريق متخصص</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-primary" />
                    <span className="text-foreground">أسعار تنافسية</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-primary" />
                    <span className="text-foreground">خدمة 24/7</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="py-16 bg-primary">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <p className="text-4xl md:text-5xl font-bold text-primary-foreground mb-2">
                    <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                  </p>
                  <p className="text-primary-foreground/70">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Vision & Mission */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Vision */}
              <div className="bg-muted rounded-xl p-8">
                <div className="w-14 h-14 bg-primary/10 rounded-lg flex items-center justify-center mb-6">
                  <Eye className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-4">رؤيتنا</h3>
                <p className="text-muted-foreground leading-relaxed">
                  أن نكون الشركة الرائدة في مجال خدمات قص وتخريم الخرسانة في المملكة العربية السعودية، من خلال تقديم خدمات عالية الجودة باستخدام أحدث التقنيات والالتزام بأعلى معايير السلامة.
                </p>
              </div>

              {/* Mission */}
              <div className="bg-muted rounded-xl p-8">
                <div className="w-14 h-14 bg-primary/10 rounded-lg flex items-center justify-center mb-6">
                  <Target className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-4">رسالتنا</h3>
                <p className="text-muted-foreground leading-relaxed">
                  تقديم خدمات قص وتخريم الخرسانة بأعلى جودة وأفضل سعر، مع الالتزام بالمواعيد ومعايير السلامة، لتحقيق رضا عملائنا وبناء علاقات طويلة الأمد معهم.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <p className="text-primary font-medium mb-2">قيمنا</p>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                القيم التي نؤمن بها
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                قيمنا هي الأساس الذي نبني عليه علاقتنا مع عملائنا وشركائنا
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {values.map((value, index) => (
                <div
                  key={index}
                  className="bg-card rounded-xl p-6 text-center border border-border hover:border-primary/50 transition-colors"
                >
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <value.icon className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-2">{value.title}</h3>
                  <p className="text-muted-foreground text-sm">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose Us */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <p className="text-primary font-medium mb-2">لماذا نحن</p>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                  لماذا تختار خبراء القص والتخريم؟
                </h2>
                <div className="space-y-6">
                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Wrench className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground mb-1">معدات متطورة</h3>
                      <p className="text-muted-foreground text-sm">
                        نستخدم أحدث معدات القص والتخريم الألمانية والسويسرية
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Users className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground mb-1">فريق متخصص</h3>
                      <p className="text-muted-foreground text-sm">
                        فريق من الفنيين المدربين على أعلى مستوى مع شهادات معتمدة
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Shield className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground mb-1">معايير سلامة</h3>
                      <p className="text-muted-foreground text-sm">
                        نلتزم بأعلى معايير السلامة الدولية في جميع أعمالنا
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Clock className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground mb-1">سرعة التنفيذ</h3>
                      <p className="text-muted-foreground text-sm">
                        ننجز المشاريع في أسرع وقت مع الحفاظ على الجودة
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative h-[500px] rounded-2xl overflow-hidden">
                <Image
                  src="/images/about-why.jpg"
                  alt="معداتنا الحديثة"
                  fill
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <CTASection />
        <RelatedBlogArticles articles={relatedBlogArticles.about} />
      </main>
      <PageEnd />
      <FloatingButtons />
    </>
  )
}

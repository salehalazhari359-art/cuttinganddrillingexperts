import Link from "next/link"
import Image from "next/image"
import {
  CheckCircle,
  ArrowLeft,
  Shield,
  Clock,
  Users,
  Wrench,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { AnimatedCounter } from "@/components/shared/animated-counter"
import { siteConfig } from "@/data/site"

const features = [
  {
    icon: Clock,
    title: "18 سنة خبرة",
    description: "خبرة واسعة في مجال قص وتخريم الخرسانة",
  },
  {
    icon: Wrench,
    title: "معدات حديثة",
    description: "نستخدم أحدث المعدات والتقنيات العالمية",
  },
  {
    icon: Users,
    title: "فريق متخصص",
    description: "فريق مدرب ومؤهل بشهادات معتمدة",
  },
  {
    icon: Shield,
    title: "معايير أمان",
    description: "نلتزم بأعلى معايير السلامة الدولية",
  },
]

export function AboutSection() {
  return (
    <section className="border-y border-border/70 bg-muted/60 py-16 sm:py-20">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="relative px-2 pb-3 sm:px-4 sm:pb-4">
            <div className="relative h-[300px] overflow-hidden rounded-2xl shadow-[0_24px_55px_rgba(20,45,69,0.18)] sm:h-[420px] lg:h-[500px]">
              <Image
                src="/images/about-home.jpg"
                alt="خبراء القص والتخريم"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-secondary/30 via-transparent to-transparent" />
            </div>
            <div className="absolute bottom-0 left-0 rounded-2xl border border-white/20 bg-gradient-to-br from-primary to-secondary p-4 text-primary-foreground shadow-[0_14px_32px_rgba(12,35,56,0.3)] transition-transform duration-300 hover:-translate-y-1 sm:bottom-2 sm:left-2 sm:p-6">
              <p className="text-3xl font-bold tabular-nums sm:text-4xl">
                <AnimatedCounter value={18} suffix="+" />
              </p>
              <p className="text-xs sm:text-sm">سنة خبرة</p>
            </div>
          </div>

          <div>
            <h2 className="mb-5 text-2xl font-bold leading-tight text-foreground sm:text-3xl md:text-4xl">
              من نحن
            </h2>
            <p className="mb-7 text-sm leading-8 text-muted-foreground sm:text-base">
              خبراء القص والتخريم هي الشركة الرسمية المتخصصة في قص وتخريم الخرسانة في جدة ومكة والطائف والسعودية. نقدم خدمات قص الخرسانة المسلحة، وتخريم الجدران والأسقف والأرضيات، وفتح الكور الماسي، وتجهيز فتحات التكييف والمواسير والمصاعد والأبواب، بخبرة تتجاوز 18 سنة وبأحدث معدات القص والتخريم في السعودية. نطاق خدماتنا يشمل: {siteConfig.serviceAreaText}.
            </p>

            <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {features.map((feature) => (
                <div key={feature.title} className="flex gap-3 rounded-xl border border-border/80 bg-card/90 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="mb-1 font-bold text-foreground">
                      {feature.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mb-8 space-y-3">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span>سرعة في التنفيذ مع الحفاظ على الجودة</span>
              </div>

              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span>أسعار تنافسية وعروض مميزة</span>
              </div>

              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span>خدمة عملاء متميزة على مدار الساعة</span>
              </div>
            </div>

            <Button size="lg" asChild className="w-full rounded-xl sm:w-auto">
              <Link href="/about" className="flex items-center gap-2">
                اعرف المزيد عنا
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>

          </div>
        </div>
      </div>
    </section>
  )
}
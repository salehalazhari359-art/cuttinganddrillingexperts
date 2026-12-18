import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, BadgeCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { services } from "@/data/services"

export function ServicesSection() {
  return (
    <section className="border-y border-border/70 bg-background py-16 sm:py-20">
      <div className="container mx-auto px-4">
        <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-4 py-1.5 text-sm font-semibold text-primary">
            <BadgeCheck className="h-4 w-4 text-[#f5a623]" />
            حلول متكاملة للمشاريع
          </p>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            خدمات قص وتخريم الخرسانة
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            نقدم مجموعة متكاملة من خدمات قص وتخريم الخرسانة باستخدام أحدث المعدات والتقنيات العالمية
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {services.map((service) => (
            <Link
              key={service.slug}
              href={`/services/${service.slug}`}
              className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_18px_35px_rgba(20,45,69,0.14)]"
            >
              <div className="relative h-52 overflow-hidden sm:h-56">
                <Image
                  src={service.image}
                  alt={service.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-secondary/95 via-secondary/20 to-transparent" />
                <span className="absolute right-4 top-4 rounded-full border border-white/20 bg-black/20 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  خبرة 18 سنة
                </span>
                <h3 className="absolute inset-x-4 bottom-4 text-lg font-bold leading-snug text-white drop-shadow sm:text-xl">
                  {service.title}
                </h3>
              </div>
              <div className="p-5 sm:p-6">
                <p className="line-clamp-2 text-sm leading-7 text-muted-foreground">
                  {service.description}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm font-semibold text-primary">
                  <span>اكتشف تفاصيل الخدمة</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 transition-all duration-200 group-hover:-translate-x-1 group-hover:bg-primary group-hover:text-primary-foreground">
                    <ArrowLeft className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-10 text-center sm:mt-12">
          <Button size="lg" variant="outline" asChild className="w-full rounded-xl sm:w-auto">
            <Link href="/services" className="flex items-center justify-center gap-2">
              عرض جميع الخدمات
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

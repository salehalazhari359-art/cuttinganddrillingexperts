"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { siteConfig } from "@/data/site"
import { AnimatedCounter } from "@/components/shared/animated-counter"

const heroSlides = [
  {
    image: "/images/services/cutting.jpg",
    title: "قص وتخريم وفتح كور بجدة ومكة والطائف",
    subtitle: "خبراء القص والتخريم"
  },
  {
    image: "/images/services/elevator.jpg",
    title: "خدمات متكاملة بأحدث المعدات",
    subtitle: "جودة عالية - سرعة تنفيذ"
  },
  {
    image: "/images/services/water-wire.jpg",
    title: "فريق متخصص ومدرب",
    subtitle: "خبرة تتجاوز 18 عاماً"
  },
  {
  image: "/images/about-hero.jpg",
  title: "نغطي جميع أنحاء المملكة",
  subtitle: "خدمات قص وتخريم الخرسانة في كافة مدن السعودية بسرعة ودقة عالية"
},
  {
    image: "/images/services/diamond.jpg",
    title: "معايير سلامة دولية",
    subtitle: "أمانك أولويتنا"
  }
]

export function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="relative flex min-h-[680px] items-center overflow-hidden pb-24 pt-28 md:min-h-[740px] md:pb-28 md:pt-36">
      {/* Background Slides */}
      {heroSlides.map((slide, index) => (
        (index === currentSlide || index === (currentSlide + 1) % heroSlides.length) && (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === currentSlide ? "opacity-100" : "opacity-0"
          }`}
        >
          <Image
            src={slide.image}
            alt={slide.title}
            fill
            sizes="100vw"
            className="object-cover"
            priority={index === 0}
          />
          <div className="absolute inset-0 bg-secondary/80" />
        </div>
        )
      ))}

      {/* Content */}
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl">
          {/* Badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_rgba(0,0,0,0.12)] backdrop-blur-md">
            <CheckCircle className="h-4 w-4 text-[#f5a623]" />
            <span className="text-sm font-medium">خدمة 24/7 في جميع أنحاء المملكة</span>
          </div>

          <h1 className="mb-4 max-w-4xl text-3xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.35)] sm:text-4xl md:text-5xl lg:text-6xl">
            خبراء القص والتخريم
          </h1>
          <p className="mb-4 text-lg font-semibold text-[#ffc257] sm:text-xl md:text-2xl">
            الموقع الرسمي لخدمات قص وتخريم الخرسانة في جدة ومكة والطائف والسعودية
          </p>

          {/* Description */}
          <p className="mb-8 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
           خدمات قص وتخريم الخرسانة عالية الجودة في {siteConfig.serviceCities.join("، ")}، وفق أعلى المعايير الدولية وبأيدي فريق احترافي مدرب على أحدث تقنيات قص وتخريم الخرسانة المسلحة.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            <Button size="lg" asChild className="w-full text-base shadow-[0_4px_0_#a76513,0_9px_20px_rgba(0,0,0,0.22)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:w-auto">
              <Link href="/contact#contact-form" className="flex items-center gap-2">
                احصل على عرض سعر
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="w-full border-white/40 bg-white/10 text-base text-white shadow-[0_4px_0_rgba(255,255,255,0.12)] backdrop-blur-sm transition-transform hover:-translate-y-0.5 hover:bg-white/20 sm:w-auto">
              <Link href="/services">
                استكشف الخدمات
              </Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="mt-8 grid grid-cols-3 gap-2 border-t border-white/20 pt-6 sm:mt-12 sm:gap-4 sm:pt-8">
            <div className="group rounded-xl border border-white/15 bg-white/10 px-2 py-3 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_rgba(0,0,0,0.12)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#ffc257]/50 hover:bg-white/15 sm:rounded-2xl sm:px-4 sm:py-4">
              <p className="text-2xl font-bold tabular-nums text-[#ffc257] drop-shadow-sm sm:text-3xl md:text-4xl">
                <AnimatedCounter value={siteConfig.stats.projects} suffix="+" />
              </p>
              <p className="mt-1 text-xs text-white/75 sm:text-sm">مشروع منجز</p>
            </div>
            <div className="group rounded-xl border border-white/15 bg-white/10 px-2 py-3 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_rgba(0,0,0,0.12)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#ffc257]/50 hover:bg-white/15 sm:rounded-2xl sm:px-4 sm:py-4">
              <p className="text-2xl font-bold tabular-nums text-[#ffc257] drop-shadow-sm sm:text-3xl md:text-4xl">
                <AnimatedCounter value={24} suffix="/7" />
              </p>
              <p className="mt-1 text-xs text-white/75 sm:text-sm">خدمة متواصلة</p>
            </div>
            <div className="group rounded-xl border border-white/15 bg-white/10 px-2 py-3 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_rgba(0,0,0,0.12)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#ffc257]/50 hover:bg-white/15 sm:rounded-2xl sm:px-4 sm:py-4">
              <p className="text-2xl font-bold tabular-nums text-[#ffc257] drop-shadow-sm sm:text-3xl md:text-4xl">
                <AnimatedCounter value={100} suffix="%" />
              </p>
              <p className="mt-1 text-xs text-white/75 sm:text-sm">جودة مضمونة</p>
            </div>
          </div>
        </div>
      </div>

      {/* Slide Indicators */}
      <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 gap-2 sm:bottom-8">
        {heroSlides.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentSlide(index)}
            aria-label={`الشريحة ${index + 1}`}
            aria-pressed={index === currentSlide}
            className={`h-3 rounded-full transition-all ${
              index === currentSlide
                ? "bg-primary w-8"
                : "bg-white/50 hover:bg-white/70"
            }`}
          />
        ))}
      </div>
    </section>
  )
}

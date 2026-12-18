"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { useTheme } from "@/components/theme-provider"
import { usePathname } from "next/navigation"
import { Award, Clock3, Menu, X, ChevronDown, Phone, MoonStar, SunMedium } from "lucide-react"
import { Button } from "@/components/ui/button"
import { navigation, siteConfig } from "@/data/site"
import { services } from "@/data/services"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b border-white/70 transition-all duration-300 after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-gradient-to-r after:from-transparent after:via-primary/50 after:to-transparent after:content-[''] ${
        isScrolled
          ? "bg-background/95 shadow-[0_10px_30px_rgba(15,35,55,0.18)] backdrop-blur-xl max-xl:bg-gradient-to-l max-xl:from-secondary max-xl:to-[#263a45]"
          : "bg-background/95 shadow-[0_6px_20px_rgba(15,35,55,0.13)] backdrop-blur-xl max-xl:bg-gradient-to-l max-xl:from-secondary max-xl:to-[#263a45]"
      }`}
    >
      <div className="hidden border-b border-white/10 bg-gradient-to-r from-secondary via-[#1d4567] to-secondary text-secondary-foreground shadow-inner md:block">
        <div className="container mx-auto flex h-9 items-center justify-between px-4 text-xs">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)]">
              <Award className="h-3.5 w-3.5 text-[#f5a623]" />
              خبرة 18 سنة
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-secondary-foreground/90 shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)]">
              <Clock3 className="h-3.5 w-3.5 text-[#f5a623]" />
              خدمة متواصلة 24/7
            </span>
          </div>
          <a
            href={`tel:${siteConfig.phone}`}
            className="inline-flex items-center gap-2 rounded-full px-2 py-1 font-medium transition-colors hover:bg-white/10 hover:text-white"
          >
            <Phone className="h-3.5 w-3.5 text-[#f5a623]" />
            <span dir="ltr">{siteConfig.phone}</span>
          </a>
        </div>
      </div>
      <div className="container mx-auto px-4">
        <div className="flex h-[68px] items-center justify-between gap-2 lg:h-[76px]">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 rounded-xl py-1 pe-2 transition-transform duration-200 hover:-translate-y-0.5 sm:gap-3"
          >
            <Image
              src="/logo.png"
              alt="خبراء القص والتخريم"
              width={64}
              height={64}
              className="h-11 w-11 rounded-xl bg-white object-contain p-0.5 drop-shadow-[0_4px_3px_rgba(15,35,55,0.2)] transition-all duration-200 group-hover:drop-shadow-[0_7px_5px_rgba(15,35,55,0.24)] sm:h-14 sm:w-14"
              priority
            />
            <div className="min-w-0">
              <p className="whitespace-nowrap text-xs font-bold text-foreground max-xl:text-secondary-foreground sm:text-lg">
                خبراء القص والتخريم
              </p>
              <p className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-[10px] text-muted-foreground max-xl:text-secondary-foreground/70 sm:gap-1.5 sm:text-xs">
                <span className="hidden sm:inline">قص وتخريم الخرسانة</span>
                <span className="hidden text-border max-xl:text-white/30 sm:inline">|</span>
                <span className="inline-flex items-center gap-1 font-semibold text-primary max-xl:text-[#ffd477]">
                  <Award className="h-3 w-3 text-[#f5a623] sm:h-3.5 sm:w-3.5" />
                  خبرة 18 سنة
                </span>
              </p>
            </div>
          </Link>

          <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-0.5 xl:flex">
            {navigation.map((item) =>
              item.name === "الخدمات" ? (
                <DropdownMenu key={item.name}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className={`h-10 gap-1 rounded-lg px-3 text-sm ${
                        pathname.startsWith(item.href)
                          ? "bg-primary/10 text-primary shadow-[inset_0_2px_4px_rgba(23,74,115,0.12)]"
                          : "text-foreground shadow-[0_2px_0_transparent] transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/5 hover:text-primary hover:shadow-[0_3px_0_rgba(23,74,115,0.18)]"
                      }`}
                    >
                      {item.name}
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-80 w-64 overflow-y-auto">
                    <DropdownMenuItem asChild>
                      <Link href="/services" className="font-medium">
                        جميع الخدمات
                      </Link>
                    </DropdownMenuItem>
                    {services.map((service) => (
                      <DropdownMenuItem key={service.slug} asChild>
                        <Link href={`/services/${service.slug}`}>
                          {service.title}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  key={item.name}
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    pathname === item.href
                      ? "bg-primary/10 text-primary shadow-[inset_0_2px_4px_rgba(23,74,115,0.12)]"
                      : "text-foreground shadow-[0_2px_0_transparent] transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/5 hover:text-primary hover:shadow-[0_3px_0_rgba(23,74,115,0.18)]"
                  }`}
                >
                  {item.name}
                </Link>
              )
            )}
          </nav>

          <div className="hidden shrink-0 items-center gap-3 xl:flex">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              aria-label={isDark ? "تبديل إلى الوضع النهاري" : "تبديل إلى الوضع الليلي"}
              className="h-10 w-10 rounded-full border border-primary/10 bg-background/80 text-primary shadow-sm transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:text-accent"
            >
              {isDark ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
            </Button>
            <a
              href={`tel:${siteConfig.phone}`}
              className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              <Phone className="h-4 w-4 text-accent-foreground" />
              <span dir="ltr">{siteConfig.phone}</span>
            </a>
            <Button
              asChild
              className="rounded-lg bg-gradient-to-b from-primary to-[#123858] shadow-[0_4px_0_#0b2b45,0_7px_12px_rgba(15,35,55,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#1c5a89] hover:to-[#17466c] hover:shadow-[0_5px_0_#0b2b45,0_10px_16px_rgba(15,35,55,0.22)] active:translate-y-1 active:shadow-[0_1px_0_#0b2b45]"
            >
              <Link href="/contact#contact-form">احصل على عرض سعر</Link>
            </Button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 xl:hidden">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              aria-label={isDark ? "تبديل إلى الوضع النهاري" : "تبديل إلى الوضع الليلي"}
              className="h-10 w-10 rounded-xl border border-primary/10 bg-background/80 text-primary shadow-sm transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:text-accent"
            >
              {isDark ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
            </Button>
            <a
              href={`tel:${siteConfig.phone}`}
              aria-label={`اتصل بنا على ${siteConfig.phone}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-accent/40 bg-accent text-sm font-bold text-accent-foreground shadow-[0_3px_0_color-mix(in_srgb,var(--accent)_65%,#8a5b00),0_6px_12px_rgba(0,0,0,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-[0_5px_0_color-mix(in_srgb,var(--accent)_65%,#8a5b00)] active:translate-y-0.5 active:shadow-[0_1px_0_color-mix(in_srgb,var(--accent)_65%,#8a5b00)] sm:w-auto sm:justify-start sm:gap-2 sm:px-3"
            >
              <Phone className="h-4 w-4 text-primary" />
              <span className="hidden sm:inline" dir="ltr">{siteConfig.phone}</span>
            </a>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl border border-white/15 bg-white/5 text-[#ffd477] shadow-[0_3px_0_rgba(0,0,0,0.2)] transition-all hover:-translate-y-0.5 hover:bg-white/10 hover:text-[#ffe3a3]"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {isOpen && (
          <div
            id="mobile-navigation"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-accent/30 bg-background/95 px-4 py-4 shadow-xl backdrop-blur-xl md:max-h-[calc(100dvh-132px)] xl:hidden"
          >
            <nav aria-label="التنقل للجوال" className="container mx-auto flex flex-col gap-1">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                    pathname === item.href
                      ? "bg-primary/10 text-primary"
                      : "text-foreground hover:bg-muted"
                  }`}
                  onClick={() => setIsOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
              <div className="mt-2 border-t border-border px-4 pt-4">
                <Button
                  asChild
                  className="w-full rounded-lg bg-gradient-to-b from-primary to-[#123858] shadow-[0_4px_0_#0b2b45,0_7px_12px_rgba(15,35,55,0.2)] transition-all active:translate-y-1 active:shadow-[0_1px_0_#0b2b45]"
                >
                  <Link href="/contact#contact-form">احصل على عرض سعر</Link>
                </Button>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
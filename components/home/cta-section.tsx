import Link from "next/link"
import Image from "next/image"
import { Phone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { siteConfig } from "@/data/site"

export function CTASection() {
  return (
    <section className="bg-gradient-to-br from-primary via-primary to-secondary py-20">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
            هل تحتاج خدماتنا؟
          </h2>
          <p className="text-xl text-primary-foreground/80 mb-8">
            تواصل معنا الآن للحصول على عرض سعر مجاني واستشارة فنية
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button
              size="lg"
              variant="secondary"
              asChild
              className="text-base"
            >
              <a
                href={`https://wa.me/${siteConfig.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2"
              >
                <Image src="/images/whatsapp-logo.png" alt="واتساب" width={20} height={20} className="w-5 h-5" />
                تواصل واتساب
              </a>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="text-base border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
            >
              <a href={`tel:${siteConfig.phone}`} className="flex items-center gap-2">
                <Phone className="w-5 h-5" />
                اتصل الآن
              </a>
            </Button>
          </div>
          <p className="mt-8 text-primary-foreground/60 text-sm">
            خدمة متوفرة 24/7 - نرد على جميع الاستفسارات
          </p>
        </div>
      </div>
    </section>
  )
}

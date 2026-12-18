"use client"

import Image from "next/image"
import { Phone } from "lucide-react"
import { siteConfig } from "@/data/site"

export function FloatingButtons() {
  return (
    <div className="fixed bottom-6 left-6 z-50 flex flex-col gap-3">
      {/* WhatsApp Button */}
      <a
        href={`https://wa.me/${siteConfig.whatsapp}`}
        target="_blank"
        rel="noopener noreferrer"
        className="w-14 h-14 rounded-xl overflow-hidden shadow-lg transition-all hover:scale-110"
        aria-label="تواصل عبر واتساب"
      >
        <Image
          src="/images/whatsapp-logo.png"
          alt="واتساب"
          width={56}
          height={56}
          className="w-full h-full object-cover"
        />
      </a>

      {/* Call Button */}
      <a
        href={`tel:${siteConfig.phone}`}
        className="flex w-14 h-14 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full items-center justify-center shadow-lg transition-all hover:scale-110 md:hidden"
        aria-label="اتصل بنا"
      >
        <Phone className="w-6 h-6" />
      </a>
    </div>
  )
}

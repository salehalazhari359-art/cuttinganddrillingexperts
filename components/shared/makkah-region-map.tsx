import Link from "next/link"
import { ArrowUpLeft, ExternalLink, MapPin } from "lucide-react"
import { siteConfig } from "@/data/site"

const mapUrl =
  "https://www.google.com/maps/search/?api=1&query=Makkah+Province%2C+Saudi+Arabia"

export function MakkahRegionMap() {
  return (
    <section className="border-y border-border bg-muted/60 py-16 sm:py-20">
      <div className="container mx-auto px-4">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <MapPin className="h-4 w-4 text-[#f5a623]" />
              نطاق الخدمة
            </p>
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
              نغطي منطقة مكة المكرمة
            </h2>
            <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">
              نخدم جدة ومكة المكرمة والطائف والمناطق القريبة. تواصل معنا لتأكيد
              توفر الخدمة في موقعك.
            </p>
          </div>
          <Link
            href={`tel:${siteConfig.phone}`}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_4px_0_#102f49] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:self-auto"
          >
            اتصل للاستفسار
            <ArrowUpLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card p-1.5 shadow-[0_18px_45px_rgba(20,45,69,0.14)]">
          <iframe
            title="خريطة منطقة مكة المكرمة"
            src="https://maps.google.com/maps?q=Makkah%20Province%2C%20Saudi%20Arabia&z=7&output=embed"
            className="h-[300px] w-full rounded-xl sm:h-[380px] lg:h-[440px]"
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>

        <div className="mt-3 flex flex-col items-center justify-between gap-3 text-center text-xs text-muted-foreground sm:flex-row sm:text-start">
          <p>
            جدة · مكة المكرمة · الطائف — اتصل بنا على{" "}
            <a
              href={`tel:${siteConfig.phone}`}
              dir="ltr"
              className="font-semibold text-primary hover:underline"
            >
              {siteConfig.phone}
            </a>
          </p>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary/5"
          >
            فتح الخريطة في Google Maps
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  )
}

import Link from "next/link"
import Image from "next/image"
import { ExternalLink, Phone, Mail, MapPin, Clock } from "lucide-react"
import { siteConfig, navigation } from "@/data/site"
import { services } from "@/data/services"
import { projects } from "@/data/projects"

export function Footer() {
  return (
    <footer className="border-t-4 border-[#e9aa2f] bg-gradient-to-br from-[#302719] via-[#514126] to-[#302719] text-[#fff8e8] shadow-[inset_0_18px_36px_-30px_rgba(245,166,35,0.55)]">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">

          {/* Company Info */}
          <div>
            <div className="flex items-center gap-3 mb-6">

              {/* Logo */}
              <Image
                src="/logo.png"
                alt="خبراء القص والتخريم"
                width={60}
                height={60}
                className="object-contain w-14 h-14"
              />

              <div>
                <p className="font-bold text-lg">
                  {siteConfig.name}
                </p>

                <p className="text-sm text-secondary-foreground/70">
                  خدمات قص وتخريم الخرسانة
                </p>
              </div>
            </div>

            <p className="text-secondary-foreground/80 text-sm leading-relaxed mb-6">
              شركة رائدة في مجال قص وتخريم الخرسانة بخبرة تتجاوز 18 عاماً،
              نقدم خدماتنا في {siteConfig.serviceAreaText} والسعودية، باستخدام أحدث معدات القص والتخريم
              وفتح الكور وفق أعلى معايير الجودة والسلامة والدقة.
            </p>

            {/* Social */}
            <div className="flex items-center gap-4">

              {/* YouTube */}
              <a
                href="https://www.youtube.com/@CuttingDrillingExperts"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-transform duration-300 hover:scale-110"
              >
                <Image
                  src="/يوتيوب.png"
                  alt="قناة خبراء القص والتخريم على يوتيوب"
                  width={42}
                  height={42}
                  className="rounded-lg"
                />
              </a>

              {/* Instagram */}
              <a
                href="https://www.instagram.com/cuttinganddrillingexperts?igsh=MWtxZm5uejd6bWVycg=="
                target="_blank"
                rel="noopener noreferrer"
                className="transition-transform duration-300 hover:scale-110"
              >
                <Image
                  src="/شعار الانسقرام.png"
                  alt="حسابنا على إنستغرام"
                  width={42}
                  height={42}
                  className="rounded-lg"
                />
              </a>

              {/* TikTok */}
              <a
                href="https://www.tiktok.com/@cuttingdrillingexperts?_r=1&_t=ZS-98d0vIr3CZb"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-transform duration-300 hover:scale-110"
              >
                <Image
                  src="/شعار تيك توك.png"
                  alt="حساب خبراء القص والتخريم على تيك توك"
                  width={42}
                  height={42}
                  className="rounded-lg"
                />
              </a>

            </div>
          </div>
                    {/* Quick Links */}
          <div>
            <h3 className="font-bold text-lg mb-6">
              روابط سريعة
            </h3>

            <ul className="space-y-3">
              {navigation.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="text-secondary-foreground/80 transition-colors hover:text-[#ffd477] text-sm"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="mb-6 text-lg font-bold">خدماتنا</h3>

            <ul className="space-y-3">
              {services.slice(0, 6).map((service) => (
                <li key={service.slug}>
                  <Link
                    href={`/services/${service.slug}`}
                    className="text-secondary-foreground/80 transition-colors hover:text-[#ffd477] text-sm"
                  >
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>

            <h3 className="mb-4 mt-8 text-lg font-bold">مشاريع مختارة</h3>
            <ul className="space-y-3">
              {projects.slice(0, 3).map((project) => (
                <li key={project.slug}>
                  <Link
                    href={`/projects/${project.slug}`}
                    className="text-sm text-secondary-foreground/80 transition-colors hover:text-[#ffd477]"
                  >
                    {project.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/projects"
                  className="text-sm font-semibold text-[#ffd477] transition-colors hover:text-white"
                >
                  عرض جميع المشاريع
                </Link>
              </li>
            </ul>
          </div>
                    {/* Contact Info */}
          <div>
            <h3 className="font-bold text-lg mb-6">
              تواصل معنا
            </h3>

            <ul className="space-y-4">

              {/* Phone */}
              <li className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#ffd477] mt-0.5" />
                <div>
                  <p className="text-sm text-secondary-foreground/70">
                    اتصل بنا
                  </p>

                  <a
                    href={`tel:${siteConfig.phone}`}
                    dir="ltr"
                    className="transition-colors hover:text-[#ffd477]"
                  >
                    {siteConfig.phone}
                  </a>
                </div>
              </li>

              {/* Email */}
              <li className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#ffd477] mt-0.5" />
                <div>
                  <p className="text-sm text-secondary-foreground/70">
                    البريد الإلكتروني
                  </p>

                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="transition-colors hover:text-[#ffd477]"
                  >
                    {siteConfig.email}
                  </a>
                </div>
              </li>

              {/* Address */}
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#ffd477] mt-0.5" />
                <div>
                  <p className="text-sm text-secondary-foreground/70">
                    الموقع
                  </p>

                  <p>{siteConfig.address}</p>
                </div>
              </li>

              {/* Working Hours */}
              <li className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#ffd477] mt-0.5" />
                <div>
                  <p className="text-sm text-secondary-foreground/70">
                    ساعات العمل
                  </p>

                  <p>{siteConfig.workingHours}</p>
                </div>
              </li>

            </ul>
          </div>

        </div>
      </div>
            {/* Bottom */}
      <div className="border-t border-secondary-foreground/10">
        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-1 items-center justify-items-center gap-4 text-center lg:grid-cols-[1fr_auto_1fr] lg:justify-items-stretch lg:gap-6">
            <Link
              href="/admin/reviews"
              aria-label="فتح لوحة إدارة التقييمات"
              className="text-xs text-secondary-foreground/70 transition-colors hover:text-[#ffd477] sm:text-sm lg:justify-self-start"
            >
              © {new Date().getFullYear()} {siteConfig.name}. جميع الحقوق محفوظة.
            </Link>

            <a
              href={`https://wa.me/${siteConfig.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`التواصل عبر واتساب على الرقم +${siteConfig.whatsapp}`}
              className="group inline-flex items-center gap-2 rounded-full bg-white py-1.5 ps-2.5 pe-3 shadow-[0_4px_18px_rgba(0,0,0,0.25)] ring-1 ring-black/5 transition-transform hover:-translate-y-0.5 touch-manipulation sm:gap-2.5 sm:py-2 sm:ps-3 sm:pe-4"
            >
              <Image
                src="/logo.jpg"
                alt=""
                width={28}
                height={20}
                className="h-5 w-auto sm:h-6"
              />
              <span className="text-xs text-slate-500 sm:text-sm">تنفيذ</span>
              <span
                dir="ltr"
                className="font-[var(--font-space-grotesk)] text-xs font-bold text-[#0a285f] sm:text-sm"
              >
                Top<span className="text-[#f5a623]">1</span>Markting
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-500 transition-colors group-hover:text-[#0a285f]" />
            </a>

            <div className="flex items-center gap-4 text-xs text-secondary-foreground/70 sm:gap-6 sm:text-sm lg:justify-self-end">
              <Link
                href="/privacy"
                className="transition-colors hover:text-[#ffd477]"
              >
                سياسة الخصوصية
              </Link>
              <Link
                href="/terms"
                className="transition-colors hover:text-[#ffd477]"
              >
                الشروط والأحكام
              </Link>
            </div>
          </div>
          <p className="mt-4 text-center text-xs leading-6 text-secondary-foreground/70 sm:text-sm">
            الموقع الرسمي لشركة خبراء القص والتخريم - قص وتخريم الخرسانة في جدة ومكة والطائف والسعودية - جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  )
}

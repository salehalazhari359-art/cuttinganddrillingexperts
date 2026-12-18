const phone = "0565883781"
const serviceCities = ["جدة", "مكة المكرمة", "الطائف", "الرياض", "المدينة المنورة", "الدمام"]
const serviceAreaText = serviceCities.join("، ")

export const siteConfig = {
  name: "خبراء القص والتخريم",
  url: "https://www.cuttinganddrillingexperts.com",
  description: `شركة خبراء القص والتخريم تقدم خدمات قص وتخريم الخرسانة في ${serviceAreaText} باحترافية عالية 24/7`,
  phone,
  whatsapp: `966${phone.slice(1)}`,
  email: "info@cuttinganddrillingexperts.com",
  serviceCities,
  serviceAreaText,
  address: "جدة، المملكة العربية السعودية",
  workingHours: "24/7",
  experience: "18 سنة",
  stats: {
    projects: 100 * 18,
    availability: "24/7",
    quality: "100%"
  },
  social: {
    twitter: "#",
    instagram: "#",
    linkedin: "#"
  }
};

export const navigation = [
  { name: "الرئيسية", href: "/" },
  { name: "من نحن", href: "/about" },
  { name: "الخدمات", href: "/services" },
  { name: "المشاريع", href: "/projects" },
  { name: "التقييمات", href: "/reviews" },
  { name: "المدونة", href: "/blog" },
  { name: "تواصل معنا", href: "/contact" }
];

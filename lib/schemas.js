import { siteConfig } from "@/data/site"

export function createOrganizationSchema() {
  return {
    "@type": "Organization",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    alternateName: "Cutting and Drilling Experts",
    url: `${siteConfig.url}/`,
    logo: `${siteConfig.url}/logo.png`,
    telephone: siteConfig.phone,
    email: siteConfig.email,
    description: `الموقع الرسمي لشركة خبراء القص والتخريم لقص وتخريم الخرسانة في ${siteConfig.serviceCities.join("، ")} والسعودية`,
    areaServed: [
      ...siteConfig.serviceCities.map((name) => ({ "@type": "City", name })),
      { "@type": "Country", name: "السعودية" },
    ],
    sameAs: [
      "https://www.youtube.com/@CuttingDrillingExperts",
      "https://www.instagram.com/cuttinganddrillingexperts",
      "https://www.tiktok.com/@cuttingdrillingexperts",
    ],
  }
}

export function createWebsiteSchema() {
  return {
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    url: `${siteConfig.url}/`,
    name: siteConfig.name,
    inLanguage: "ar",
    publisher: { "@id": `${siteConfig.url}/#organization` },
  }
}

const sectionPaths = {
  المدونة: "/blog",
  أعمالنا: "/projects",
  مشاريعنا: "/projects",
  الخدمات: "/services",
  خدماتنا: "/services",
  "إدارة المدونة": "/blog-admin",
}

function normalizePath(path) {
  if (!path || path === "/") return "/"
  const pathname = path.startsWith("/") ? path : `/${path}`
  return pathname.replace(/\/+$/, "")
}

export function generateBreadcrumb(title, slug, section) {
  const requestedTitle = typeof title === "string" ? title.trim() : ""
  const pageTitle = requestedTitle
    ? requestedTitle
      .split(siteConfig.name)
      .join("")
      .replace(/\s+/g, " ")
      .replace(/^[\s|]+|[\s|]+$/g, "")
      .trim() ||
      siteConfig.name
    : siteConfig.name
  const pagePath = normalizePath(slug)
  const sectionName = typeof section === "string" ? section.trim() : ""
  const sectionPath = sectionName
    ? normalizePath(sectionPaths[sectionName] ?? sectionName)
    : ""
  const items = [{ name: siteConfig.name, path: "/" }]

  if (
    sectionName &&
    sectionPath !== "/" &&
    sectionPath !== pagePath
  ) {
    items.push({ name: sectionName, path: sectionPath })
  }

  if (pagePath === "/") {
    items[0].name = pageTitle
  } else {
    items.push({ name: pageTitle, path: pagePath })
  }

  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name.trim() || "خبراء القص والتخريم",
      item: new URL(item.path, siteConfig.url).toString(),
    })),
  }
}

const cityAliases = [
  {
    name: "المدينة المنورة",
    aliases: ["المدينة المنورة", "المدينه المنوره", "المدينة", "المدينه", "madinah", "medina", "al-madinah"],
  },
  {
    name: "مكة المكرمة",
    aliases: ["مكة المكرمة", "مكة المكرمه", "مكة", "mecca", "makkah"],
  },
  { name: "جدة", aliases: ["جدة", "جده", "jeddah", "jedda"] },
  { name: "الطائف", aliases: ["الطائف", "طائف", "taif", "tayf"] },
  { name: "الرياض", aliases: ["الرياض", "رياض", "riyadh"] },
  { name: "الدمام", aliases: ["الدمام", "دمام", "dammam"] },
]

export function getArticleCity(text, slug = "") {
  const value = `${typeof text === "string" ? text : ""} ${typeof slug === "string" ? slug : ""}`
    .toLowerCase()
    .trim()
  if (!value) return ""

  let matchedCity
  for (const city of cityAliases) {
    for (const alias of city.aliases) {
      if (/^[a-z-]+$/i.test(alias)) {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        const match = new RegExp(`(^|[^a-z])${escaped}($|[^a-z])`, "i").exec(value)
        if (match) {
          const index = match.index + match[1].length
          if (!matchedCity || index < matchedCity.index || (index === matchedCity.index && alias.length > matchedCity.length)) {
            matchedCity = { name: city.name, index, length: alias.length }
          }
        }
      } else {
        const index = value.indexOf(alias)
        if (index >= 0
          && (!matchedCity || index < matchedCity.index || (index === matchedCity.index && alias.length > matchedCity.length))) {
          matchedCity = { name: city.name, index, length: alias.length }
        }
      }
    }
  }
  return matchedCity?.name ?? ""
}

export function buildArticleKeywords(title, city = "") {
  const cleanTitle = typeof title === "string" ? title.replace(/\s+/g, " ").trim() : ""
  if (!cleanTitle) return []

  const phrases = cleanTitle
    .split(/[|،,]/)
    .map((phrase) => phrase.replace(/\s+/g, " ").trim())
    .filter(Boolean)
  const keywords = [...phrases]

  if (city && !cleanTitle.includes(city)) {
    keywords.push(...phrases.map((phrase) => `${phrase} في ${city}`))
  }

  return [...new Set(keywords)]
}

function plainText(html) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim()
}

function normalizeFaqSchema(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined

  const mainEntity = value.mainEntity
  if (!Array.isArray(mainEntity)) return undefined

  const questions = mainEntity
    .map((item) => {
      if (!item || typeof item !== "object") return undefined
      const name = typeof item.name === "string" ? item.name.trim() : ""
      const acceptedAnswer = item.acceptedAnswer
      const answer = acceptedAnswer && typeof acceptedAnswer === "object"
        && typeof acceptedAnswer.text === "string"
        ? acceptedAnswer.text.trim()
        : ""

      return name && answer
        ? {
            "@type": "Question",
            name,
            acceptedAnswer: { "@type": "Answer", text: answer },
          }
        : undefined
    })
    .filter(Boolean)

  return questions.length ? { "@type": "FAQPage", mainEntity: questions } : undefined
}

export function getArticleFaqSchema(content, storedFaqSchema) {
  const storedSchema = normalizeFaqSchema(storedFaqSchema)
  if (storedSchema) return storedSchema

  const faqSection = (typeof content === "string" ? content : "").match(
    /<h[1-2]\b[^>]*>[\s\S]*?(?:\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0634\u0627\u0626\u0639\u0629|\u0623\u0633\u0626\u0644\u0629 \u0634\u0627\u0626\u0639\u0629)[\s\S]*?<\/h[1-2]>([\s\S]*?)(?=<h[1-2]\b|$)/i,
  )?.[1]
  if (!faqSection) return undefined

  const questions = [...faqSection.matchAll(/<h([3-6])\b[^>]*>([\s\S]*?)<\/h\1>\s*<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map(([, , questionHtml, answerHtml]) => ({
      "@type": "Question",
      name: plainText(questionHtml),
      acceptedAnswer: {
        "@type": "Answer",
        text: plainText(answerHtml),
      },
    }))
    .filter((question) => question.name && question.acceptedAnswer.text)

  return questions.length ? { "@type": "FAQPage", mainEntity: questions } : undefined
}

export function createArticleSchema({
  title,
  slug,
  description,
  image,
  city,
  datePublished,
  dateModified,
  storedSchema = {},
  canonicalUrl,
  siteUrl,
  organizationId,
  websiteId,
}) {
  const url = canonicalUrl || `${siteUrl}/blog/${slug}`
  const keywords = buildArticleKeywords(title, city)
  const schemaImage = Array.isArray(image)
    ? image.filter((url) => typeof url === "string" && url)
    : image ? { "@type": "ImageObject", url: image } : undefined

  return {
    ...storedSchema,
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: title,
    name: title,
    description,
    ...(schemaImage?.length !== 0 && schemaImage ? { image: schemaImage } : {}),
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: { "@id": organizationId },
    publisher: { "@id": organizationId },
    areaServed: city && city !== "السعودية"
      ? { "@type": "City", name: city }
      : { "@type": "Country", name: "السعودية" },
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    keywords,
    inLanguage: "ar",
    isPartOf: { "@id": websiteId },
  }
}

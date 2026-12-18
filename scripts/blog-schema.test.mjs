import test from "node:test"
import assert from "node:assert/strict"

import {
  buildArticleKeywords,
  createArticleSchema,
  getArticleCity,
  getArticleFaqSchema,
} from "../lib/blog-schema.mjs"
import { getPublishedCmsBlogPostCacheTag } from "../lib/blog-cache-tags.mjs"
import { getBlogImageAltMap, getBlogSeoTitle } from "../lib/blog-seo.mjs"

test("uses the SEO title with an article-title fallback", () => {
  assert.equal(getBlogSeoTitle({ title: "عنوان المقال", seoTitle: "عنوان SEO" }), "عنوان SEO")
  assert.equal(getBlogSeoTitle({ title: "عنوان المقال", seoTitle: "  " }), "عنوان المقال")
})

test("maps article image alt text to its resolved URL", () => {
  const imageAlts = getBlogImageAltMap(
    '<img src="/images/inline.jpg" alt="وصف الصورة">',
    "https://example.com",
  )

  assert.equal(imageAlts.get("https://example.com/images/inline.jpg"), "وصف الصورة")
  assert.equal(imageAlts.get("https://example.com/images/cover.jpg"), undefined)
})

test("extracts the supported cities from titles or slugs", () => {
  assert.equal(getArticleCity("قص وتخريم الخرسانة بجدة"), "جدة")
  assert.equal(getArticleCity("مقال عن قص الخرسانة", "concrete-cutting-jeddah"), "جدة")
  assert.equal(getArticleCity("خدمات في مكة"), "مكة المكرمة")
  assert.equal(getArticleCity("الطائف", "core-cutting-taif"), "الطائف")
  assert.equal(getArticleCity("مقال عام", "core-cutting-riyadh"), "الرياض")
  assert.equal(getArticleCity("المدينة المنورة"), "المدينة المنورة")
  assert.equal(getArticleCity("مقال عن مدينة الدمام"), "الدمام")
  assert.equal(getArticleCity("دليل خدمات في تبوك"), "")
})

test("creates phrase keywords from the title, not individual words", () => {
  assert.deepEqual(
    buildArticleKeywords("قص الخرسانة | دليل الخدمات", "أبها"),
    ["قص الخرسانة", "دليل الخدمات", "قص الخرسانة في أبها", "دليل الخدمات في أبها"],
  )
})

test("extracts FAQPage only from real questions and answers in article content", () => {
  const content = [
    "<h2>الأسئلة الشائعة</h2>",
    "<h3>كم يستغرق العمل؟</h3><p>يعتمد على حجم المشروع.</p>",
  ].join("")

  assert.equal(getArticleFaqSchema(content).mainEntity[0].name, "كم يستغرق العمل؟")
  assert.equal(getArticleFaqSchema("<p>لا يوجد قسم أسئلة</p>"), undefined)
})

test("article schema uses only the article city for areaServed", () => {
  const schema = createArticleSchema({
    title: "قص الخرسانة بأبها",
    slug: "cutting-abha",
    description: "وصف",
    image: "https://example.com/image.jpg",
    city: "أبها",
    siteUrl: "https://example.com",
    organizationId: "https://example.com/#organization",
    websiteId: "https://example.com/#website",
  })

  assert.deepEqual(schema.areaServed, { "@type": "City", name: "أبها" })
  assert.deepEqual(schema.keywords, ["قص الخرسانة بأبها"])
})

test("uses Saudi Arabia as the area when the article has no city", () => {
  const schema = createArticleSchema({
    title: "دليل عام",
    slug: "general-guide",
    description: "وصف",
    image: "https://example.com/image.jpg",
    city: "",
    storedSchema: { areaServed: [{ "@type": "City", name: "جدة" }] },
    siteUrl: "https://example.com",
    organizationId: "https://example.com/#organization",
    websiteId: "https://example.com/#website",
  })

  assert.deepEqual(schema.areaServed, { "@type": "Country", name: "السعودية" })
})

test("keeps an article alias canonicalized to its original page", () => {
  const schema = createArticleSchema({
    title: "مقال منشور",
    slug: "legacy-alias",
    canonicalUrl: "https://example.com/blog/original-slug",
    description: "وصف",
    image: "https://example.com/image.jpg",
    city: "",
    siteUrl: "https://example.com",
    organizationId: "https://example.com/#organization",
    websiteId: "https://example.com/#website",
  })

  assert.equal(schema.url, "https://example.com/blog/original-slug")
  assert.equal(schema["@id"], "https://example.com/blog/original-slug#article")
  assert.deepEqual(schema.mainEntityOfPage, {
    "@type": "WebPage",
    "@id": "https://example.com/blog/original-slug",
  })
})

test("keeps per-article cache tags within Next.js limits for long non-Latin slugs", () => {
  const slug = "مقال-عربي-طويل-".repeat(40)
  const tag = getPublishedCmsBlogPostCacheTag(slug)

  assert.ok(tag.length < 256)
  assert.match(tag, /^published-cms-blog-post:[a-f0-9]{64}$/)
  assert.equal(getPublishedCmsBlogPostCacheTag(encodeURIComponent(slug)), tag)
})

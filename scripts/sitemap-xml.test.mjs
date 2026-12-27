import test from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

import {
  addImageSitemapEntries,
  createUrlset,
  extractUrlsetEntries,
  mergeUrlsetEntries,
} from "../lib/sitemap-xml.mjs"

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://www.cuttinganddrillingexperts.com/blog/old-post</loc></url>
<url><loc>https://www.cuttinganddrillingexperts.com/blog/static-post</loc></url>
</urlset>
`

test("merges generated URLs without dropping existing entries or duplicating URLs", () => {
  const generated = createUrlset([
    {
      url: "https://www.cuttinganddrillingexperts.com/blog/new-post",
      xml: "<url><loc>https://www.cuttinganddrillingexperts.com/blog/new-post</loc><lastmod>2026-11-09T08:00:00.000Z</lastmod></url>",
    },
  ], ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"')
  const updated = mergeUrlsetEntries(sitemap, generated, "post sitemap", { preserveExisting: true })

  assert.equal(extractUrlsetEntries(updated, "post sitemap").entries.length, 3)
  assert.match(updated, /blog\/old-post/)
  assert.match(updated, /blog\/static-post/)
  assert.match(updated, /blog\/new-post/)
  assert.throws(() => extractUrlsetEntries(
    '<urlset><url><loc>https://example.com/a</loc></url><url><loc>https://example.com/a</loc></url></urlset>',
    "post sitemap",
  ), /duplicate URL/)
})

test("adds article image URLs while preserving existing sitemap metadata", () => {
  const pageUrl = "https://www.cuttinganddrillingexperts.com/blog/image-test"
  const current = createUrlset([
    {
      url: pageUrl,
      xml: `<url><loc>${pageUrl}</loc><lastmod>2026-11-09</lastmod></url>`,
    },
  ], ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"')
  const updated = addImageSitemapEntries(current, new Map([[pageUrl, [
    { url: "https://www.cuttinganddrillingexperts.com/images/featured.jpg", caption: "Featured & inline" },
    { url: "https://www.cuttinganddrillingexperts.com/images/inline.jpg", caption: "" },
  ]]]), "image sitemap")
  const { attributes, entries } = extractUrlsetEntries(updated, "image sitemap")

  assert.match(attributes, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/)
  assert.match(entries[0].xml, /<lastmod>2026-11-09<\/lastmod>/)
  assert.match(entries[0].xml, /<image:loc>https:\/\/www\.cuttinganddrillingexperts\.com\/images\/featured\.jpg<\/image:loc>/)
  assert.match(entries[0].xml, /<image:caption>Featured &amp; inline<\/image:caption>/)
  assert.match(entries[0].xml, /<image:loc>https:\/\/www\.cuttinganddrillingexperts\.com\/images\/inline\.jpg<\/image:loc>/)
  assert.equal(addImageSitemapEntries(updated, new Map([[pageUrl, [
    { url: "https://www.cuttinganddrillingexperts.com/images/featured.jpg", caption: "Featured & inline" },
    { url: "https://www.cuttinganddrillingexperts.com/images/inline.jpg", caption: "" },
  ]]]), "image sitemap"), updated)
})

test("replaces stale image URLs for managed pages without changing their page metadata", () => {
  const pageUrl = "https://www.cuttinganddrillingexperts.com/blog/updated-image-test"
  const current = createUrlset([
    {
      url: pageUrl,
      xml: `<url><loc>${pageUrl}</loc><image:image><image:loc>https://www.cuttinganddrillingexperts.com/images/old.jpg</image:loc></image:image></url>`,
    },
  ], ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"')
  const updated = addImageSitemapEntries(current, new Map([[pageUrl, [
    { url: "https://www.cuttinganddrillingexperts.com/images/current.jpg", caption: "" },
  ]]]), "image sitemap")

  assert.doesNotMatch(updated, /images\/old\.jpg/)
  assert.match(updated, /images\/current\.jpg/)
})

test("the public article sitemap uses Firestore with a static build fallback and the sync script only manages videos", async () => {
  const [route, synchronizer, robots, imageSitemap, staticPosts] = await Promise.all([
    readFile(new URL("../app/sitemap.ts", import.meta.url), "utf8"),
    readFile(new URL("./sync-static-sitemaps.mjs", import.meta.url), "utf8"),
    readFile(new URL("../app/robots.ts", import.meta.url), "utf8"),
    readFile(new URL("../public/image-sitemap.xml", import.meta.url), "utf8"),
    readFile(new URL("../data/sitemap-posts.json", import.meta.url), "utf8"),
  ])
  const posts = JSON.parse(staticPosts)

  assert.match(route, /\.where\("status", "==", "published"\)/)
  assert.match(route, /\.select\("slug", "updatedAt", "status"\)/)
  assert.match(route, /hasFirebaseAdminConfig\(\)/)
  assert.match(route, /getStaticSitemapPosts\(\)/)
  assert.match(route, /revalidate: 3600/)
  assert.doesNotMatch(route, /data\/blog/)
  assert.ok(posts.length > 0)
  assert.ok(posts.every(({ slug }) => typeof slug === "string" && slug.trim()))
  assert.doesNotMatch(synchronizer, /data\/blog\.ts/)
  assert.doesNotMatch(synchronizer, /public\/sitemap\.xml/)
  assert.match(robots, /image-sitemap\.xml/)
  assert.ok(extractUrlsetEntries(imageSitemap, "image sitemap").entries.length > 0)
  await assert.rejects(
    readFile(new URL("../public/sitemap.xml", import.meta.url)),
    (error) => error.code === "ENOENT",
  )
})

test("adds a verified video entry without dropping existing video entries", () => {
  const current = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
<url><loc>https://www.cuttinganddrillingexperts.com/projects/old-project</loc><video:video><video:player_loc>https://www.youtube.com/embed/real-id</video:player_loc></video:video></url>
</urlset>`
  const addition = `<url>
  <loc>https://www.cuttinganddrillingexperts.com/projects/new-project</loc>
  <video:video>
    <video:thumbnail_loc>https://www.cuttinganddrillingexperts.com/images/projects/real.jpg</video:thumbnail_loc>
    <video:title>Verified title</video:title>
    <video:description>Verified description</video:description>
    <video:content_loc>https://www.cuttinganddrillingexperts.com/video/real.mp4</video:content_loc>
  </video:video>
</url>`
  const added = createUrlset(
    [{ url: "https://www.cuttinganddrillingexperts.com/projects/new-project", xml: addition }],
    ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"',
  )
  const updated = mergeUrlsetEntries(current, added, "video sitemap", { preserveExisting: true })

  assert.equal((updated.match(/<loc>/g) ?? []).length, 2)
  assert.match(updated, /projects\/old-project/)
  assert.match(updated, /projects\/new-project/)
  assert.match(updated, /video:content_loc/)
})

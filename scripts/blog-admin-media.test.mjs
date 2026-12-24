import test from "node:test"
import assert from "node:assert/strict"

import { getFeaturedImageUrlFromPostData } from "../lib/blog-admin-media.mjs"

test("uses a saved featured image URL before the schema fallback", () => {
  assert.equal(
    getFeaturedImageUrlFromPostData({
      featuredImageUrl: "/images/new-cover.webp",
      schema: { image: "/images/old-cover.webp" },
    }),
    "/images/new-cover.webp",
  )
})

test("restores a cover saved in schema when the featured image fields are empty", () => {
  assert.equal(
    getFeaturedImageUrlFromPostData({ schema: { image: { url: "/images/saved-cover.webp" } } }),
    "/images/saved-cover.webp",
  )
  assert.equal(
    getFeaturedImageUrlFromPostData({ schema: { image: "/images/saved-cover.webp" } }),
    "/images/saved-cover.webp",
  )
})

test("does not mistake the old schema cover for the selected media image", () => {
  assert.equal(
    getFeaturedImageUrlFromPostData({
      schema: { image: "/images/old-cover.webp" },
    }, "new-media-id"),
    "",
  )
})

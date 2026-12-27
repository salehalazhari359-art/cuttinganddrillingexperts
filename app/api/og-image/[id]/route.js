import { NextResponse } from "next/server"

import { getPublicCmsBlogMedia } from "@/lib/blog-content"
import { hasFirebaseAdminConfig } from "@/lib/firebase-admin"

export const runtime = "nodejs"
export const revalidate = 86400

const CACHE_LIMIT = 60
const CACHE_CONTROL = "public, max-age=0, s-maxage=2592000, stale-while-revalidate=604800"
const jpegCache = new Map()

function jpegResponse(buffer) {
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=604800, immutable",
      "CDN-Cache-Control": "public, s-maxage=31536000, stale-while-revalidate=604800",
      "Content-Length": String(buffer.length),
    },
  })
}

export async function GET(_request, { params }) {
  const { id } = await params
  const mediaId = decodeURIComponent(id)

  const cached = jpegCache.get(mediaId)
  if (cached) return jpegResponse(cached)

  try {
    if (!hasFirebaseAdminConfig()) {
      return NextResponse.json({ error: "Image storage is not configured" }, { status: 503 })
    }

    const media = await getPublicCmsBlogMedia(mediaId)
    if (!media) {
      return NextResponse.json({ error: "Image not found" }, { status: 404, headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300" } })
    }
    if ("empty" in media) {
      return NextResponse.json({ error: "Image payload is empty" }, { status: 404, headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300" } })
    }
    if ("storageUrl" in media) {
      return NextResponse.redirect(media.storageUrl, {
        status: 307,
        headers: { "Cache-Control": CACHE_CONTROL },
      })
    }

    const sharpModule = await import("sharp")
    const sharp = sharpModule.default ?? sharpModule

    const source = Buffer.from(media.imageBase64, "base64")
    const jpeg = await sharp(source)
      .resize({ width: 1200, height: 630, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 82 })
      .toBuffer()

    if (jpegCache.size >= CACHE_LIMIT) {
      const oldest = jpegCache.keys().next().value
      if (oldest !== undefined) jpegCache.delete(oldest)
    }
    jpegCache.set(mediaId, jpeg)

    return jpegResponse(jpeg)
  } catch (error) {
    return NextResponse.json(
      {
        error: "og-image-failed",
        message: String((error && error.message) || error),
        code: String((error && error.code) || ""),
      },
      { status: 500 },
    )
  }
}

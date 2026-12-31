import { NextResponse } from "next/server"
import { getCloudflareContext } from "@opennextjs/cloudflare"

import { getPublicCmsBlogMedia } from "@/lib/blog-content"
import { hasFirebaseAdminConfig } from "@/lib/firebase-admin"

export const runtime = "nodejs"
export const revalidate = 86400

const CACHE_LIMIT = 60
const CACHE_CONTROL = "public, max-age=0, s-maxage=2592000, stale-while-revalidate=604800"
const imageCache = new Map()

function imageResponse(buffer, mimeType) {
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": mimeType,
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=604800, immutable",
      "CDN-Cache-Control": "public, s-maxage=31536000, stale-while-revalidate=604800",
      "Content-Length": String(buffer.length),
    },
  })
}

export async function GET(_request, { params }) {
  const { id } = await params
  const mediaId = decodeURIComponent(id)

  const cached = imageCache.get(mediaId)
  if (cached) return cached.clone()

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

    const source = Buffer.from(media.imageBase64, "base64")
    const { env } = await getCloudflareContext({ async: true })
    let response
    if (env.IMAGES) {
      const output = await env.IMAGES.input(source)
        .transform({ width: 1200, height: 630, fit: "scale-down", background: "#ffffff" })
        .output({ format: "image/jpeg", quality: 82 })
      response = await output.response({
        headers: {
          "Cache-Control": "public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=604800, immutable",
          "CDN-Cache-Control": "public, s-maxage=31536000, stale-while-revalidate=604800",
        },
      })
    } else {
      response = imageResponse(source, media.mimeType)
    }

    if (imageCache.size >= CACHE_LIMIT) {
      const oldest = imageCache.keys().next().value
      if (oldest !== undefined) imageCache.delete(oldest)
    }
    imageCache.set(mediaId, response.clone())

    return response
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

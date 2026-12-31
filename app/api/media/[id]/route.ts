import { createHash } from "node:crypto"
import { NextResponse } from "next/server"

import { getPublicCmsBlogMedia } from "@/lib/blog-content"
import { hasFirebaseAdminConfig } from "@/lib/firebase-admin"

const mediaCacheControl = "public, max-age=31536000, immutable"
const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
])

async function loadMedia(id: string) {
  if (!hasFirebaseAdminConfig()) return { error: "Image storage is not configured", status: 503 } as const

  const media = await getPublicCmsBlogMedia(id)
  if (!media) return { error: "Image not found", status: 404 } as const
  if ("storageUrl" in media && typeof media.storageUrl === "string") {
    return { storageUrl: media.storageUrl } as const
  }
  if ("empty" in media) return { error: "Image payload is empty", status: 404 } as const
  if (!("imageBase64" in media) || !("mimeType" in media)) {
    return { error: "Image payload is invalid", status: 404 } as const
  }

  const buffer = Buffer.from(media.imageBase64, "base64")
  if (!allowedMimeTypes.has(media.mimeType)) {
    return { error: "Image type is not supported", status: 415 } as const
  }
  return { buffer, mimeType: media.mimeType } as const
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const media = await loadMedia(id)
    if ("error" in media) {
      return NextResponse.json({ error: media.error }, {
        status: media.status,
        headers: { "Cache-Control": "private, no-store" },
      })
    }
    if ("storageUrl" in media && typeof media.storageUrl === "string") {
      return NextResponse.redirect(media.storageUrl, {
        status: 307,
        headers: { "Cache-Control": mediaCacheControl },
      })
    }
    const etag = `"${createHash("sha256").update(media.buffer).digest("base64url")}"`
    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: { "ETag": etag, "Cache-Control": mediaCacheControl },
      })
    }
    return new NextResponse(media.buffer, {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Cache-Control": mediaCacheControl,
        "Content-Length": String(media.buffer.length),
        "ETag": etag,
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    console.error("Media fetch error:", error)
    return NextResponse.json({ error: "Unable to load image" }, { status: 500 })
  }
}

export async function HEAD(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const media = await loadMedia(id)
    if ("error" in media) {
      return new NextResponse(null, {
        status: media.status,
        headers: { "Cache-Control": "private, no-store" },
      })
    }
    if ("storageUrl" in media && typeof media.storageUrl === "string") {
      return NextResponse.redirect(media.storageUrl, {
        status: 307,
        headers: { "Cache-Control": mediaCacheControl },
      })
    }
    const etag = `"${createHash("sha256").update(media.buffer).digest("base64url")}"`
    return new NextResponse(null, {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Cache-Control": mediaCacheControl,
        "Content-Length": String(media.buffer.length),
        "ETag": etag,
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    console.error("Media HEAD error:", error)
    return new NextResponse(null, { status: 500 })
  }
}

import { NextResponse } from "next/server"

import { getPublicCmsBlogMedia } from "@/lib/blog-content"
import { hasFirebaseAdminConfig } from "@/lib/firebase-admin"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  try {
    if (!hasFirebaseAdminConfig()) {
      return NextResponse.json({ error: "Image storage is not configured" }, { status: 503 })
    }

    const media = await getPublicCmsBlogMedia(id)
    if (!media) {
      return NextResponse.json({ error: "Image not found" }, { status: 404, headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300" } })
    }

    if ("storageUrl" in media) {
      return NextResponse.redirect(media.storageUrl, { status: 307, headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" } })
    }
    if ("empty" in media) {
      return NextResponse.json({ error: "Image payload is empty" }, { status: 404, headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300" } })
    }

    const buffer = Buffer.from(media.imageBase64, "base64")

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=604800, immutable",
        "CDN-Cache-Control": "public, s-maxage=31536000, stale-while-revalidate=604800",
        "Content-Length": String(buffer.length),
      },
    })
  } catch (error) {
    console.error("Media fetch error:", error)
    return NextResponse.json({ error: "Unable to load image" }, { status: 500 })
  }
}

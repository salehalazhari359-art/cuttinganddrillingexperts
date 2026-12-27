import { NextResponse } from "next/server"

import { getPublicCmsBlogMedia } from "@/lib/blog-content"
import { hasFirebaseAdminConfig } from "@/lib/firebase-admin"

const mediaCacheControl = "public, max-age=0, s-maxage=2592000, stale-while-revalidate=604800"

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
      return NextResponse.json({ error: "Image not found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } })
    }

    if ("storageUrl" in media) {
      return NextResponse.redirect(media.storageUrl, {
        status: 307,
        headers: { "Cache-Control": mediaCacheControl },
      })
    }
    if ("empty" in media) {
      return NextResponse.json({ error: "Image payload is empty" }, { status: 404, headers: { "Cache-Control": "private, no-store" } })
    }

    const buffer = Buffer.from(media.imageBase64, "base64")

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Cache-Control": mediaCacheControl,
        "Content-Length": String(buffer.length),
      },
    })
  } catch (error) {
    console.error("Media fetch error:", error)
    return NextResponse.json({ error: "Unable to load image" }, { status: 500 })
  }
}

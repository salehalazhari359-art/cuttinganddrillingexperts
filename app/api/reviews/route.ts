import { NextResponse } from "next/server"

import { getApprovedReviews } from "@/lib/reviews"
import { hasFirebaseAdminConfig } from "@/lib/firebase-admin"

export async function GET() {
  if (!hasFirebaseAdminConfig()) {
    return NextResponse.json({ error: "Review service is unavailable" }, { status: 503 })
  }

  try {
    const reviews = await getApprovedReviews()
    return NextResponse.json(reviews, {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=21600, stale-while-revalidate=86400, stale-if-error=86400",
      },
    })
  } catch (error) {
    console.error("Unable to load approved reviews:", error)
    return NextResponse.json({ error: "Review service is unavailable" }, { status: 503 })
  }
}

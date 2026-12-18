import { NextResponse } from "next/server"

import { getApprovedReviews } from "@/lib/reviews"
import { hasFirebaseAdminConfig } from "@/lib/firebase-admin"

export async function GET() {
  if (!hasFirebaseAdminConfig()) {
    return NextResponse.json({ error: "Review service is unavailable" }, { status: 503 })
  }

  try {
    const reviews = await getApprovedReviews()
    return NextResponse.json(reviews)
  } catch (error) {
    console.error("Unable to load approved reviews:", error)
    return NextResponse.json({ error: "Review service is unavailable" }, { status: 503 })
  }
}

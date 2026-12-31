import { revalidatePath, revalidateTag } from "next/cache"
import { NextResponse } from "next/server"

import { hasFirebaseAdminConfig, verifyAdminIdToken } from "@/lib/firebase-admin"

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization")
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : ""
  if (!token) return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  if (!hasFirebaseAdminConfig()) {
    return NextResponse.json({ error: "Firebase Admin is not configured" }, { status: 503 })
  }

  try {
    const decodedToken = await verifyAdminIdToken(token)
    if (decodedToken.admin !== true) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }
  } catch (error) {
    console.error("Review cache revalidation authentication failed:", error)
    return NextResponse.json({ error: "Invalid authentication token" }, { status: 401 })
  }
  revalidateTag("approved-reviews", "max")
  revalidatePath("/api/reviews")
  return NextResponse.json({ revalidated: true })
}

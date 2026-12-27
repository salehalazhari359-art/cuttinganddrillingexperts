import { getAuth, type DecodedIdToken } from "firebase-admin/auth"
import { revalidatePath, revalidateTag } from "next/cache"
import { NextResponse } from "next/server"

import { getAdminApp, hasFirebaseAdminConfig } from "@/lib/firebase-admin"

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization")
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : ""
  if (!token) return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  if (!hasFirebaseAdminConfig()) {
    return NextResponse.json({ error: "Firebase Admin is not configured" }, { status: 503 })
  }

  let decodedToken: DecodedIdToken
  try {
    decodedToken = await getAuth(getAdminApp()).verifyIdToken(token)
  } catch (error) {
    console.error("Review cache revalidation authentication failed:", error)
    return NextResponse.json({ error: "Invalid authentication token" }, { status: 401 })
  }
  if (decodedToken.admin !== true) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }

  revalidateTag("approved-reviews", "max")
  revalidatePath("/api/reviews")
  return NextResponse.json({ revalidated: true })
}

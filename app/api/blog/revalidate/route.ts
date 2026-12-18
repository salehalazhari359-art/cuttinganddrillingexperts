import { getAuth, type DecodedIdToken } from "firebase-admin/auth"
import { revalidatePath, revalidateTag } from "next/cache"
import { NextResponse } from "next/server"

import { getAdminApp, hasFirebaseAdminConfig } from "@/lib/firebase-admin"
import { getPublishedCmsBlogPostCacheTag } from "@/lib/blog-cache-tags.mjs"

const invalidTokenErrorCodes = new Set([
  "auth/argument-error",
  "auth/id-token-expired",
  "auth/id-token-revoked",
  "auth/invalid-id-token",
])

function getErrorCode(error: unknown): string | undefined {
  return error && typeof error === "object" && "code" in error && typeof error.code === "string"
    ? error.code
    : undefined
}

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization")
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : ""

  if (!token) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  }

  if (!hasFirebaseAdminConfig()) {
    return NextResponse.json({ error: "Firebase Admin is not configured" }, { status: 503 })
  }

  let decodedToken: DecodedIdToken
  try {
    decodedToken = await getAuth(getAdminApp()).verifyIdToken(token)
  } catch (error) {
    console.error("Blog cache revalidation authentication failed:", error)
    const status = invalidTokenErrorCodes.has(getErrorCode(error) ?? "") ? 401 : 503
    return NextResponse.json({
      error: status === 401 ? "Invalid authentication token" : "Firebase Admin is unavailable",
    }, { status })
  }

  if (decodedToken.admin !== true) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: "A valid JSON body is required" }, { status: 400 })
  }

  const body = payload && typeof payload === "object" ? payload as Record<string, unknown> : {}
  const rawSlugs = Array.isArray(body.slugs)
    ? body.slugs
    : typeof body.slug === "string" ? [body.slug] : []
  const slugs = [...new Set(rawSlugs.filter(
    (slug): slug is string =>
      typeof slug === "string" &&
      slug.length > 0 &&
      slug.length <= 200 &&
      !slug.includes("/") &&
      !slug.includes("\\"),
  ))]

  if (!slugs.length || slugs.length > 500) {
    return NextResponse.json({ error: "Provide between 1 and 500 valid article slugs" }, { status: 400 })
  }

  try {
    for (const slug of slugs) {
      revalidateTag(getPublishedCmsBlogPostCacheTag(slug), { expire: 0 })
      revalidatePath(`/blog/${encodeURIComponent(slug)}`, "page")
    }
    revalidateTag("published-cms-blog-posts", { expire: 0 })
    revalidateTag("published-sitemap-posts", { expire: 0 })
    revalidatePath("/blog", "page")
    revalidatePath("/blog/page/[page]", "page")
    return NextResponse.json({ revalidated: true, slugs })
  } catch (error) {
    console.error("Blog cache revalidation failed:", error)
    return NextResponse.json({ error: "Blog cache revalidation failed" }, { status: 500 })
  }
}

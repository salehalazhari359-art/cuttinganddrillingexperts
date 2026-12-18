import { getAuth } from "firebase-admin/auth"
import { FieldPath } from "firebase-admin/firestore"
import { NextResponse } from "next/server"

import { getAdminApp, getAdminDb, hasFirebaseAdminConfig } from "@/lib/firebase-admin"

const pageSize = 20
const postListFields = [
  "title",
  "slug",
  "category",
  "status",
  "featuredImageId",
  "publishedAt",
  "createdAt",
  "updatedAt",
  "projectPost",
]

function getTimestamp(value: unknown): string | null {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? value.toISOString() : null
  }
  if (typeof value === "string") {
    const date = new Date(value)
    return Number.isFinite(date.getTime()) ? date.toISOString() : null
  }
  if (!value || typeof value !== "object" || !("toDate" in value) || typeof value.toDate !== "function") {
    return null
  }
  const date = value.toDate()
  return date instanceof Date && Number.isFinite(date.getTime()) ? date.toISOString() : null
}

function privateJson(body: unknown, status = 200) {
  const response = NextResponse.json(body, { status })
  response.headers.set("Cache-Control", "private, no-store")
  return response
}

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization")
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : ""
  if (!token) return privateJson({ error: "Authentication required" }, 401)
  if (!hasFirebaseAdminConfig()) return privateJson({ error: "Firebase Admin is not configured" }, 503)

  let isAdmin: boolean
  try {
    const decodedToken = await getAuth(getAdminApp()).verifyIdToken(token)
    isAdmin = decodedToken.admin === true
  } catch (error) {
    console.error("Admin blog list authentication failed:", error)
    return privateJson({ error: "Invalid authentication token" }, 401)
  }
  if (!isAdmin) return privateJson({ error: "Admin access required" }, 403)

  const cursor = new URL(request.url).searchParams.get("cursor")
  if (cursor && (cursor.length > 1500 || cursor.includes("/"))) {
    return privateJson({ error: "Invalid page cursor" }, 400)
  }

  try {
    const db = getAdminDb()
    let postsQuery = db
      .collection("posts")
      .select(...postListFields)
      .orderBy(FieldPath.documentId())
    if (cursor) postsQuery = postsQuery.startAfter(cursor)

    const [snapshot, stats] = await Promise.all([
      postsQuery.limit(pageSize).get(),
      cursor
        ? Promise.resolve(null)
        : Promise.all([
            db.collection("posts").count().get(),
            db.collection("posts").where("status", "==", "published").count().get(),
            db.collection("posts").where("status", "==", "draft").count().get(),
            db.collection("posts").where("status", "==", "scheduled").count().get(),
            db.collection("categories").count().get(),
            db.collection("mediaAssets").count().get(),
          ]).then(([total, published, drafts, scheduled, categories, media]) => ({
            total: total.data().count,
            published: published.data().count,
            drafts: drafts.data().count,
            scheduled: scheduled.data().count,
            categories: categories.data().count,
            media: media.data().count,
          })),
    ])
    return privateJson({
      posts: snapshot.docs.map((post) => {
        const data = post.data()
        return {
          id: post.id,
          ...data,
          publishedAt: getTimestamp(data.publishedAt),
          createdAt: getTimestamp(data.createdAt),
          updatedAt: getTimestamp(data.updatedAt),
        }
      }),
      nextCursor: snapshot.docs[snapshot.docs.length - 1]?.id ?? null,
      hasMore: snapshot.size === pageSize,
      ...(stats ? { stats } : {}),
    })
  } catch (error) {
    console.error("Admin blog page load failed:", error)
    const code = error && typeof error === "object" && "code" in error
      ? String(error.code)
      : ""
    const exhausted = code === "8" || code === "resource-exhausted" || code === "RESOURCE_EXHAUSTED"
    return privateJson({
      error: exhausted ? "Firestore read quota exhausted" : "Unable to load blog posts",
      code: exhausted ? "RESOURCE_EXHAUSTED" : code,
    }, 503)
  }
}

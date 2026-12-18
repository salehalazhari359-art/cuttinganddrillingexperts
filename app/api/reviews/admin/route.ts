import { getAuth } from "firebase-admin/auth"
import { FieldPath, Timestamp } from "firebase-admin/firestore"
import { NextResponse } from "next/server"

import { getAdminApp, getAdminDb, hasFirebaseAdminConfig } from "@/lib/firebase-admin"

const pageSize = 20
type ReviewCursor = { id: string; seconds: number; nanoseconds: number }

function toIsoDate(value: unknown) {
  const date = value && typeof value === "object" && "toDate" in value
    && typeof value.toDate === "function"
    ? value.toDate()
    : value
  return date instanceof Date && Number.isFinite(date.getTime()) ? date.toISOString() : null
}

function getCursorTimestamp(value: unknown) {
  if (value instanceof Timestamp) {
    return { seconds: value.seconds, nanoseconds: value.nanoseconds }
  }
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return { seconds: Math.floor(value.getTime() / 1000), nanoseconds: (value.getTime() % 1000) * 1_000_000 }
  }
  return null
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

  try {
    const decodedToken = await getAuth(getAdminApp()).verifyIdToken(token)
    if (decodedToken.admin !== true) return privateJson({ error: "Admin access required" }, 403)
  } catch (error) {
    console.error("Admin reviews authentication failed:", error)
    return privateJson({ error: "Invalid authentication token" }, 401)
  }

  const cursor = new URL(request.url).searchParams.get("cursor")
  if (cursor && (cursor.length > 1500 || cursor.includes("/"))) {
    return privateJson({ error: "Invalid review page cursor" }, 400)
  }
  let cursorValues: ReviewCursor | null = null
  if (cursor) {
    try {
      const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as Partial<ReviewCursor> | null
      if (
        !parsed
        || typeof parsed.id !== "string"
        || !Number.isInteger(parsed.seconds)
        || !Number.isInteger(parsed.nanoseconds)
        || (parsed.nanoseconds ?? -1) < 0
        || (parsed.nanoseconds ?? 1_000_000_000) >= 1_000_000_000
      ) {
        return privateJson({ error: "Invalid review page cursor" }, 400)
      }
      cursorValues = {
        id: parsed.id,
        seconds: parsed.seconds as number,
        nanoseconds: parsed.nanoseconds as number,
      }
    } catch {
      return privateJson({ error: "Invalid review page cursor" }, 400)
    }
  }

  try {
    const reviewsQuery = getAdminDb().collection("reviews")
      .select("name", "rating", "comment", "status", "createdAt")
      .orderBy("createdAt", "desc")
      .orderBy(FieldPath.documentId(), "desc")
    const snapshot = await (cursorValues
      ? reviewsQuery.startAfter(
          new Timestamp(cursorValues.seconds, cursorValues.nanoseconds),
          cursorValues.id,
        )
      : reviewsQuery)
      .limit(pageSize)
      .get()

    return privateJson({
      reviews: snapshot.docs.map((item) => {
        const data = item.data()
        return {
          id: item.id,
          name: String(data.name ?? ""),
          rating: Number(data.rating ?? 0),
          comment: String(data.comment ?? ""),
          status: data.status,
          createdAt: toIsoDate(data.createdAt),
        }
      }),
      nextCursor: (() => {
        const lastReview = snapshot.docs[snapshot.docs.length - 1]
        if (!lastReview) return null
        const timestamp = getCursorTimestamp(lastReview.get("createdAt"))
        if (!timestamp) return null
        return Buffer.from(JSON.stringify({ ...timestamp, id: lastReview.id })).toString("base64url")
      })(),
      hasMore: snapshot.size === pageSize,
    })
  } catch (error) {
    console.error("Admin reviews page load failed:", error)
    const code = error && typeof error === "object" && "code" in error
      ? String(error.code)
      : ""
    const exhausted = code === "8" || code === "resource-exhausted" || code === "RESOURCE_EXHAUSTED"
    return privateJson({
      error: exhausted ? "Firestore read quota exhausted" : "Unable to load reviews",
      code: exhausted ? "RESOURCE_EXHAUSTED" : code,
    }, 503)
  }
}

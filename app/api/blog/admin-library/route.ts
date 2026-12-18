import { getAuth } from "firebase-admin/auth"
import { FieldPath } from "firebase-admin/firestore"
import { NextResponse } from "next/server"

import { getAdminApp, getAdminDb, hasFirebaseAdminConfig } from "@/lib/firebase-admin"

const pageSize = 20
const mediaFields = [
  "fileName",
  "mimeType",
  "width",
  "height",
  "sizeBytes",
  "data",
]

function privateJson(body: unknown, status = 200) {
  const response = NextResponse.json(body, { status })
  response.headers.set("Cache-Control", "private, no-store")
  return response
}

function toBase64(value: unknown) {
  if (value instanceof Uint8Array) return Buffer.from(value).toString("base64")
  if (
    value
    && typeof value === "object"
    && "toUint8Array" in value
    && typeof value.toUint8Array === "function"
  ) {
    return Buffer.from(value.toUint8Array()).toString("base64")
  }
  return ""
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
    console.error("Admin blog library authentication failed:", error)
    return privateJson({ error: "Invalid authentication token" }, 401)
  }

  const params = new URL(request.url).searchParams
  const cursor = params.get("cursor")
  if (cursor && (cursor.length > 1500 || cursor.includes("/"))) {
    return privateJson({ error: "Invalid media page cursor" }, 400)
  }

  try {
    const db = getAdminDb()
    const mediaQuery = db.collection("mediaAssets")
      .select(...mediaFields)
      .orderBy(FieldPath.documentId())
    const snapshot = await (cursor ? mediaQuery.startAfter(cursor) : mediaQuery)
      .limit(pageSize)
      .get()
    const includeReferences = params.get("includeReferences") === "1"
    let references: {
      categories: Array<{ id: string; name: string; slug: string; description: string }>
      tags: Array<{ id: string; name: string; slug: string }>
    } = { categories: [], tags: [] }

    if (includeReferences) {
      const [categories, tags] = await Promise.all([
        db.collection("categories").select("name", "slug", "description")
          .orderBy(FieldPath.documentId()).get(),
        db.collection("tags").select("name", "slug")
          .orderBy(FieldPath.documentId()).get(),
      ])
      references = {
        categories: categories.docs.map((item) => ({
          id: item.id,
          name: String(item.get("name") ?? ""),
          slug: String(item.get("slug") ?? ""),
          description: String(item.get("description") ?? ""),
        })),
        tags: tags.docs.map((item) => ({
          id: item.id,
          name: String(item.get("name") ?? ""),
          slug: String(item.get("slug") ?? ""),
        })),
      }
    }

    return privateJson({
      ...references,
      media: snapshot.docs.map((item) => {
        const data = item.data()
        return {
          id: item.id,
          fileName: String(data.fileName ?? "untitled"),
          mimeType: String(data.mimeType ?? "image/webp"),
          width: Number(data.width ?? 0),
          height: Number(data.height ?? 0),
          sizeBytes: Number(data.sizeBytes ?? 0),
          dataBase64: toBase64(data.data),
        }
      }),
      nextCursor: snapshot.docs[snapshot.docs.length - 1]?.id ?? null,
      hasMore: snapshot.size === pageSize,
    })
  } catch (error) {
    console.error("Admin blog library load failed:", error)
    const code = error && typeof error === "object" && "code" in error
      ? String(error.code)
      : ""
    const exhausted = code === "8" || code === "resource-exhausted" || code === "RESOURCE_EXHAUSTED"
    return privateJson({
      error: exhausted ? "Firestore read quota exhausted" : "Unable to load blog library",
      code: exhausted ? "RESOURCE_EXHAUSTED" : code,
    }, 503)
  }
}

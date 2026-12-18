import { unstable_cache } from "next/cache"

import { getAdminDb } from "@/lib/firebase-admin"

export type PublicReview = {
  id: string
  name: string
  rating: number
  comment: string
  createdAt: string | null
}

function getTimestamp(value: unknown): string | null {
  let date: Date | null = null
  if (value instanceof Date) date = value
  else if (typeof value === "string" || typeof value === "number") date = new Date(value)
  else if (value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function") {
    date = value.toDate()
  }
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : null
}

export const getApprovedReviews = unstable_cache(async (): Promise<PublicReview[]> => {
  const snapshot = await getAdminDb()
    .collection("reviews")
    .where("status", "==", "approved")
    .get()

  return snapshot.docs.flatMap((document) => {
    const data = document.data()
    if (
      data.status !== "approved" ||
      typeof data.name !== "string" ||
      typeof data.comment !== "string" ||
      typeof data.rating !== "number" ||
      !Number.isFinite(data.rating)
    ) {
      return []
    }

    return [{
      id: document.id,
      name: data.name,
      rating: data.rating,
      comment: data.comment,
      createdAt: getTimestamp(data.createdAt),
    }]
  }).sort((a, b) => Date.parse(b.createdAt ?? "") - Date.parse(a.createdAt ?? ""))
}, ["approved-reviews"], { revalidate: 86400 })

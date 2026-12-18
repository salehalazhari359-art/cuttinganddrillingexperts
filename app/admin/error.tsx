"use client"

import { AdminFirestoreError } from "@/components/admin/firestore-error"

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return <AdminFirestoreError error={error} reset={reset} />
}

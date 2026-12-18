"use client"

import { AdminFirestoreError } from "@/components/admin/firestore-error"

export default function BlogAdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return <AdminFirestoreError error={error} reset={reset} />
}

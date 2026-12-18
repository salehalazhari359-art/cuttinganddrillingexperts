"use client"

import { Button } from "@/components/ui/button"

function isQuotaError(error: Error) {
  const candidate = error as Error & { code?: string }
  const code = String(candidate.code ?? "").toLowerCase()
  const message = error.message.toLowerCase()
  return code === "8"
    || code.includes("resource-exhausted")
    || message.includes("resource_exhausted")
    || message.includes("resource-exhausted")
}

export function AdminFirestoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const exhausted = isQuotaError(error)

  return (
    <main className="container mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 px-4 text-center" dir="rtl">
      <h1 className="text-2xl font-bold">
        {exhausted ? "تم استنفاد حصة قراءة Firestore" : "تعذر تحميل لوحة الإدارة"}
      </h1>
      <p className="text-muted-foreground">
        {exhausted
          ? "تجاوزت قاعدة البيانات حصة القراءة المتاحة حاليًا. انتظر تجدد الحصة ثم أعد المحاولة."
          : "حدث خطأ أثناء تحميل لوحة الإدارة. أعد المحاولة."}
      </p>
      <Button onClick={reset}>إعادة المحاولة</Button>
    </main>
  )
}

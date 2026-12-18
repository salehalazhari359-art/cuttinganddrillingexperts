"use client"

import { useEffect, useState } from "react"
import { deleteDoc, doc, updateDoc } from "firebase/firestore"
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from "firebase/auth"
import Link from "next/link"
import { Home, LogOut, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { auth, hasFirebaseWebConfig, db } from "@/lib/firebase"

type Review = {
  id: string
  name: string
  rating: number
  comment: string
  status: "pending" | "approved" | "rejected"
  createdAt?: string | null
}

type ReviewPage = {
  reviews: Review[]
  nextCursor: string | null
  hasMore: boolean
}

function formatReviewDate(createdAt?: Review["createdAt"]) {
  if (!createdAt) return "حديثاً"
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return "حديثاً"
  return new Intl.DateTimeFormat("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

function getLoadError(error: unknown) {
  const code = error && typeof error === "object" && "code" in error
    ? String(error.code).toLowerCase()
    : ""
  const message = error instanceof Error ? error.message.toLowerCase() : ""
  if (
    code === "8"
    || code.includes("resource-exhausted")
    || message.includes("resource_exhausted")
    || message.includes("resource-exhausted")
  ) {
    return "تم استنفاد حصة قراءة Firestore. انتظر تجدد الحصة ثم أعد المحاولة."
  }
  return "تعذر تحميل التقييمات، تحقق من اتصال Firebase وصلاحيات المدير."
}

export default function AdminReviewsPage() {
  const [user, setUser] = useState<User | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [loadingReviews, setLoadingReviews] = useState(false)
  const [pageCursors, setPageCursors] = useState<Array<string | null>>([null])
  const [pageIndex, setPageIndex] = useState(0)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMoreReviews, setHasMoreReviews] = useState(false)

  useEffect(() => onAuthStateChanged(auth, async (currentUser) => {
    if (!currentUser) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const token = await currentUser.getIdTokenResult(true)
      if (token.claims.admin !== true) {
        await signOut(auth)
        setError("لا تملك صلاحية الدخول إلى لوحة الإدارة")
        setLoading(false)
        return
      }
      setUser(currentUser)
    } catch (authError) {
      console.error("Admin reviews permission check failed:", authError)
      setError("تعذر التحقق من صلاحيات الحساب")
    } finally {
      setLoading(false)
    }
  }), [])

  const loadReviews = async (cursor: string | null = null): Promise<boolean> => {
    const currentUser = auth.currentUser
    if (!currentUser) return false

    setLoadingReviews(true)
    try {
      const params = new URLSearchParams()
      if (cursor) params.set("cursor", cursor)
      const response = await fetch(`/api/reviews/admin?${params.toString()}`, {
        headers: { Authorization: `Bearer ${await currentUser.getIdToken()}` },
        cache: "no-store",
      })
      const result = await response.json() as ReviewPage & { error?: string; code?: string }
      if (!response.ok) {
        const requestError = new Error(result.error ?? `Unable to load reviews: ${response.status}`)
        if (result.code) Object.assign(requestError, { code: result.code })
        throw requestError
      }
      setReviews(result.reviews)
      setNextCursor(result.nextCursor)
      setHasMoreReviews(result.hasMore)
      setError("")
      return true
    } catch (loadError) {
      console.error("Admin reviews load failed:", loadError)
      setError(getLoadError(loadError))
      return false
    } finally {
      setLoadingReviews(false)
    }
  }

  useEffect(() => {
    if (user) {
      setPageCursors([null])
      setPageIndex(0)
      void loadReviews(null)
    }
  }, [user])

  const revalidatePublicReviews = async () => {
    const currentUser = auth.currentUser
    if (!currentUser) throw new Error("Admin session is no longer available")

    const response = await fetch("/api/reviews/revalidate", {
      method: "POST",
      headers: { Authorization: `Bearer ${await currentUser.getIdToken()}` },
    })
    if (!response.ok) throw new Error(`Review cache revalidation failed: ${response.status}`)
  }

  const login = async (event: React.FormEvent) => {
    event.preventDefault()
    setError("")
    if (!hasFirebaseWebConfig) {
      setError("إعدادات Firebase للموقع غير موجودة. أضف قيم NEXT_PUBLIC_FIREBASE_* إلى ملف .env.local")
      return
    }
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
      const token = await credential.user.getIdTokenResult(true)
      if (token.claims.admin !== true) {
        await signOut(auth)
        setError("تم تسجيل الدخول، لكن الحساب لا يملك صلاحية الأدمن")
      }
    } catch (loginError) {
      const code = loginError instanceof Error && "code" in loginError ? String(loginError.code) : ""
      const messages: Record<string, string> = {
        "auth/invalid-api-key": "إعدادات Firebase غير صحيحة أو تشير إلى مشروع مختلف",
        "auth/operation-not-allowed": "تسجيل الدخول بالبريد وكلمة المرور غير مفعّل في Firebase Console",
        "auth/user-disabled": "حساب الأدمن معطل في Firebase Authentication",
        "auth/user-not-found": "الحساب غير موجود في مشروع Firebase الحالي",
        "auth/wrong-password": "كلمة المرور غير صحيحة، اضبطها من Firebase Console",
        "auth/invalid-credential": "بيانات الدخول غير صحيحة أو كلمة المرور غير مضبوطة لهذا الحساب",
      }
      setError(messages[code] ?? "تعذر تسجيل الدخول، تحقق من إعدادات Firebase وبيانات الحساب")
    }
  }

  const changeStatus = async (id: string, status: "approved" | "rejected") => {
    try {
      await updateDoc(doc(db, "reviews", id), { status })
      setReviews((current) => current.map((review) => review.id === id ? { ...review, status } : review))
      setError("")
      try {
        await revalidatePublicReviews()
      } catch (revalidationError) {
        console.error("Public review cache revalidation failed:", revalidationError)
        setError("تم تحديث التقييم، لكن تعذر تحديث كاش الموقع العام.")
      }
    } catch (updateError) {
      console.error("Review status update failed:", updateError)
      setError("تعذر تحديث حالة التقييم.")
    }
  }

  const removeReview = async (id: string) => {
    if (!window.confirm("هل تريد حذف هذا التقييم نهائياً؟")) return
    try {
      await deleteDoc(doc(db, "reviews", id))
      setReviews((current) => current.filter((review) => review.id !== id))
      setError("")
      try {
        await revalidatePublicReviews()
      } catch (revalidationError) {
        console.error("Public review cache revalidation failed:", revalidationError)
        setError("تم حذف التقييم، لكن تعذر تحديث كاش الموقع العام.")
      }
    } catch (deleteError) {
      console.error("Review deletion failed:", deleteError)
      setError("تعذر حذف التقييم.")
    }
  }

  const goToNextPage = async () => {
    if (!nextCursor || !hasMoreReviews || loadingReviews) return
    const nextPage = pageIndex + 1
    if (await loadReviews(nextCursor)) {
      setPageCursors((current) => [...current.slice(0, nextPage), nextCursor])
      setPageIndex(nextPage)
    }
  }

  const goToPreviousPage = async () => {
    if (pageIndex === 0 || loadingReviews) return
    const previousPage = pageIndex - 1
    if (await loadReviews(pageCursors[previousPage])) setPageIndex(previousPage)
  }

  if (loading) return <main className="container mx-auto px-4 py-32 text-center">جارٍ التحقق من الصلاحيات...</main>
  if (!user) return <main className="container mx-auto flex min-h-screen items-center justify-center px-4 py-20"><form onSubmit={login} className="w-full max-w-md space-y-5 rounded-xl border border-border bg-background p-8 shadow-sm" dir="rtl"><Button asChild variant="ghost" className="-mr-3"><Link href="/"><Home className="h-4 w-4" />العودة إلى الموقع</Link></Button><h1 className="text-2xl font-bold">تسجيل الدخول إلى لوحة التحكم</h1><p className="text-sm text-muted-foreground">يلزم حساب Firebase يحمل صلاحية المسؤول.</p><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="البريد الإلكتروني" required /><Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="كلمة المرور" required />{error && <p className="text-sm text-destructive">{error}</p>}<Button type="submit" className="w-full">تسجيل الدخول</Button></form></main>

  return (
    <main className="container mx-auto min-h-screen px-4 py-28" dir="rtl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-semibold text-primary">لوحة التحكم</p><h1 className="text-3xl font-bold">إدارة التقييمات</h1></div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/"><Home className="h-4 w-4" />العودة إلى الموقع</Link></Button>
          <Button asChild variant="outline"><Link href="/blog-admin">لوحة المدونة</Link></Button>
          <Button variant="outline" onClick={() => signOut(auth)}><LogOut className="h-4 w-4" /> تسجيل الخروج</Button>
        </div>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-4">
        {loadingReviews && <p className="text-muted-foreground">جارٍ تحميل التقييمات...</p>}
        {!loadingReviews && reviews.length === 0 && <p className="text-muted-foreground">لا توجد تقييمات.</p>}
        {reviews.map((review) => (
          <article key={review.id} className="rounded-xl border border-border bg-background p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-bold">{review.name}</h2>
                <p className="mt-1 text-amber-500">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p>
                <time className="mt-1 block text-sm text-muted-foreground">{formatReviewDate(review.createdAt)}</time>
              </div>
              <span className={`rounded-full px-3 py-1 text-sm ${review.status === "pending" ? "bg-amber-100 text-amber-800" : review.status === "approved" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                {review.status === "pending" ? "معلق" : review.status === "approved" ? "معتمد" : "مرفوض"}
              </span>
            </div>
            <p className="my-4 leading-7 text-muted-foreground">{review.comment}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => changeStatus(review.id, "approved")} disabled={review.status === "approved"}>موافقة</Button>
              <Button size="sm" variant="outline" onClick={() => changeStatus(review.id, "rejected")} disabled={review.status === "rejected"}>رفض</Button>
              <Button size="sm" variant="destructive" onClick={() => removeReview(review.id)}><Trash2 className="h-4 w-4" /> حذف</Button>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-center gap-3">
        <Button variant="outline" onClick={() => void goToPreviousPage()} disabled={pageIndex === 0 || loadingReviews}>السابق</Button>
        <span className="text-sm text-muted-foreground">صفحة {pageIndex + 1}</span>
        <Button variant="outline" onClick={() => void goToNextPage()} disabled={!hasMoreReviews || loadingReviews}>التالي</Button>
      </div>
    </main>
  )
}

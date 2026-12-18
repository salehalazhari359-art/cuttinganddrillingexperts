"use client"

import { FormEvent, useEffect, useState } from "react"
import { addDoc, collection, serverTimestamp } from "firebase/firestore"
import { Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { db } from "@/lib/firebase"

type Review = {
  id: string
  name: string
  rating: number
  comment: string
  createdAt: string | null
}

function Stars({ rating, interactive = false, onChange }: { rating: number; interactive?: boolean; onChange?: (value: number) => void }) {
  return (
    <div className="flex items-center gap-1" dir="ltr" aria-label={`تقييم ${rating} من 5`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <button
          key={value}
          type={interactive ? "button" : undefined}
          className={interactive ? "rounded p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" : "cursor-default"}
          onClick={() => onChange?.(value)}
          aria-label={interactive ? `${value} نجوم` : undefined}
          tabIndex={interactive ? 0 : -1}
        >
          <Star className={`h-6 w-6 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />
        </button>
      ))}
    </div>
  )
}

function formatDate(createdAt: Review["createdAt"]) {
  if (!createdAt) return "حديثاً"
  return new Intl.DateTimeFormat("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(createdAt))
}

export function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [error, setError] = useState("")

  useEffect(() => {
    const loadReviews = async () => {
      try {
        const response = await fetch("/api/reviews")
        if (!response.ok) throw new Error(`Review request failed: ${response.status}`)
        setReviews(await response.json() as Review[])
      } catch {
        setError("تعذر تحميل التقييمات حالياً")
      }
    }
    void loadReviews()
  }, [])

  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0

  return (
    <section id="reviews" className="border-y border-border bg-card py-16 sm:py-20">
      <div className="container mx-auto px-4">
        <div className="mb-9 flex flex-col gap-6 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex rounded-full border border-primary/15 bg-primary/5 px-4 py-1.5 text-sm font-semibold text-primary">
              آراء عملائنا
            </p>
            <h2 className="mb-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
              تجارب حقيقية من عملائنا
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              نعتز بثقة عملائنا. اقرأ تجاربهم وشاركنا رأيك بعد تنفيذ الخدمة.
            </p>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4 shadow-sm sm:min-w-64 sm:p-5">
            <div className="text-center">
              <p className="text-3xl font-bold tabular-nums text-foreground sm:text-4xl">
                {average.toFixed(1)}
              </p>
              <Stars rating={Math.round(average)} />
            </div>
            <div className="border-s border-border ps-4 text-sm leading-6 text-muted-foreground">
              متوسط التقييم
              <br />
              <strong className="text-foreground">{reviews.length} تقييم معتمد</strong>
            </div>
          </div>
        </div>
        {error && (
          <p className="mb-5 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        {reviews.length === 0 && !error ? (
          <p className="rounded-2xl border border-dashed border-border bg-background p-8 text-center text-muted-foreground">
            لا توجد تقييمات منشورة حتى الآن.
          </p>
        ) : (
          <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="relative min-h-52 overflow-hidden rounded-2xl border border-border bg-background p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg sm:p-6"
              >
                <span aria-hidden="true" className="absolute -top-5 left-4 text-7xl font-bold leading-none text-primary/10">
                  ”
                </span>
                <div className="relative mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <strong className="text-base text-foreground sm:text-lg">{review.name}</strong>
                    <div className="mt-2"><Stars rating={review.rating} /></div>
                  </div>
                  <time className="text-xs text-muted-foreground sm:text-sm">{formatDate(review.createdAt)}</time>
                </div>
                <p className="relative text-sm leading-7 text-muted-foreground sm:text-base">
                  {review.comment}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export function ReviewForm() {
  const [name, setName] = useState("")
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage("")
    setError("")
    const cleanName = name.trim()
    const cleanComment = comment.trim()
    if (cleanName.length < 2 || cleanName.length > 100) return setError("يرجى إدخال الاسم بين حرفين و100 حرف")
    if (rating < 1 || rating > 5) return setError("يرجى اختيار تقييم من نجمة إلى 5 نجوم")
    if (cleanComment.length < 5 || cleanComment.length > 2000) return setError("يرجى إدخال تعليق بين 5 و2000 حرف")

    setIsSubmitting(true)
    try {
      await addDoc(collection(db, "reviews"), { name: cleanName, rating, comment: cleanComment, status: "pending", createdAt: serverTimestamp() })
      setName("")
      setRating(0)
      setComment("")
      setMessage("تم إرسال تقييمك بنجاح، وسيظهر بعد مراجعته من الإدارة")
    } catch {
      setError("تعذر إرسال التقييم، يرجى المحاولة مرة أخرى")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section id="review-form" className="border-t border-border bg-primary/5 py-16">
      <div className="container mx-auto px-4">
        <form onSubmit={submitReview} className="mx-auto max-w-2xl space-y-4 rounded-xl border border-border bg-background p-6">
          <h2 className="text-xl font-bold">أضف تقييمك</h2>
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="اسم العميل" maxLength={100} aria-label="اسم العميل" />
          <div><p className="mb-2 text-sm font-medium">التقييم</p><Stars rating={rating} interactive onChange={setRating} /></div>
          <Textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="اكتب تعليقك هنا" maxLength={2000} rows={5} aria-label="التعليق" />
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          {message && <p className="text-sm text-green-700" role="status">{message}</p>}
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "جارٍ الإرسال..." : "إرسال التقييم"}</Button>
        </form>
      </div>
    </section>
  )
}
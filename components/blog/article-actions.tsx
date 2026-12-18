"use client"

import { useState } from "react"
import { Check, Copy, Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ArticleActionsProps {
  title: string
  url: string
}

export function ArticleActions({ title, url }: ArticleActionsProps) {
  const [message, setMessage] = useState("")

  const shareArticle = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        setMessage("تم فتح خيارات المشاركة")
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return
        setMessage("تعذرت مشاركة المقال")
      }
      return
    }

    await copyLink()
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setMessage("تم نسخ رابط المقال")
    } catch {
      setMessage("تعذر نسخ الرابط، يمكنك نسخه من شريط العنوان")
    }
  }

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#25d366] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1eae55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25d366] focus-visible:ring-offset-2"
          aria-label="مشاركة المقال عبر واتساب"
        >
          واتساب
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#1877f2] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1264d8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877f2] focus-visible:ring-offset-2"
          aria-label="مشاركة المقال عبر فيسبوك"
        >
          فيسبوك
        </a>
        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#17202a] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17202a] focus-visible:ring-offset-2"
          aria-label="مشاركة المقال عبر إكس"
        >
          إكس
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-10 rounded-full"
          onClick={shareArticle}
        >
          <Share2 className="h-4 w-4" />
          مشاركة أخرى
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-10 rounded-full"
          onClick={copyLink}
        >
          {message === "تم نسخ رابط المقال" ? (
            <Check className="h-4 w-4 text-emerald-600" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          نسخ الرابط
        </Button>
      </div>
      <span className="min-h-5 text-xs text-muted-foreground" role="status" aria-live="polite">
        {message}
      </span>
    </div>
  )
}

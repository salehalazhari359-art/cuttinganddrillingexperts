"use client"

import { useEffect, useState } from "react"
import { Calendar } from "lucide-react"

import {
  formatAbsoluteDateTime,
  formatRelativeTime,
} from "@/lib/relative-time"

const second = 1_000
const minute = 60 * second

export function PublicationTime({
  date,
  className,
  showPublicationAge = false,
}: {
  date: string
  className?: string
  showPublicationAge?: boolean
}) {
  const [now, setNow] = useState<number | null>(null)
  const parsedDate = new Date(date)
  const isValidDate = !Number.isNaN(parsedDate.getTime())
  const hasTime = /[T ]\d{2}:\d{2}/.test(date)
  const publicationTimestamp = isValidDate ? parsedDate.getTime() : null
  const absoluteDate = isValidDate
    ? formatAbsoluteDateTime(parsedDate, hasTime && !showPublicationAge)
    : date

  useEffect(() => {
    if (publicationTimestamp === null || !hasTime) return

    let timeoutId: number
    const updateTime = () => {
      const currentTime = Date.now()
      setNow(currentTime)
      const age = Math.abs(currentTime - publicationTimestamp)
      timeoutId = window.setTimeout(updateTime, age < minute ? second : minute)
    }

    updateTime()
    return () => window.clearTimeout(timeoutId)
  }, [hasTime, publicationTimestamp, showPublicationAge])

  return (
    showPublicationAge ? (
      <span className="inline-flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3.5 py-2 text-muted-foreground">
          <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
          <time dateTime={date} className={className}>
            {absoluteDate}
          </time>
        </span>
        {now !== null && isValidDate && hasTime && (
          <time
            dateTime={date}
            className="inline-flex items-center rounded-full border border-accent/25 bg-accent/10 px-3.5 py-2 font-medium text-accent-foreground"
          >
              نُشر {formatRelativeTime(parsedDate, new Date(now))}
          </time>
        )}
      </span>
    ) : (
      <time dateTime={date} className={className}>
        {absoluteDate}
        {now !== null && isValidDate && hasTime
          ? ` (${formatRelativeTime(parsedDate, new Date(now))})`
          : ""}
      </time>
    )
  )
}

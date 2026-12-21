import { Calendar } from "lucide-react"

import { formatAbsoluteDateTime } from "@/lib/relative-time"

export function PublicationTime({
  date,
  className,
  showCalendarIcon = false,
}: {
  date: string
  className?: string
  showCalendarIcon?: boolean
}) {
  const parsedDate = new Date(date)
  const isValidDate = !Number.isNaN(parsedDate.getTime())
  const absoluteDate = isValidDate ? formatAbsoluteDateTime(parsedDate, false) : date

  return (
    showCalendarIcon ? (
      <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3.5 py-2 text-muted-foreground">
        <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
        <time dateTime={date} className={className}>
          {absoluteDate}
        </time>
      </span>
    ) : (
      <time dateTime={date} className={className}>
        {absoluteDate}
      </time>
    )
  )
}

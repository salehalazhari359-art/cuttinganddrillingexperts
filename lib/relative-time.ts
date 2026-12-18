const second = 1000
const minute = 60 * second
const hour = 60 * minute
const day = 24 * hour
const week = 7 * day
const month = 30.4375 * day
const year = 365.25 * day

export function formatRelativeTime(date: Date, now: Date): string {
  const difference = date.getTime() - now.getTime()
  if (!Number.isFinite(difference)) return ""

  const absoluteDifference = Math.abs(difference)
  const formatter = new Intl.RelativeTimeFormat("ar-SA", { numeric: "auto" })

  if (absoluteDifference < minute) {
    return formatter.format(Math.round(difference / second), "second")
  }
  if (absoluteDifference < hour) {
    return formatter.format(Math.round(difference / minute), "minute")
  }
  if (absoluteDifference < day) {
    return formatter.format(Math.round(difference / hour), "hour")
  }
  if (absoluteDifference < week) {
    return formatter.format(Math.round(difference / day), "day")
  }
  if (absoluteDifference < month) {
    return formatter.format(Math.round(difference / week), "week")
  }
  if (absoluteDifference < year) {
    return formatter.format(Math.round(difference / month), "month")
  }
  return formatter.format(Math.round(difference / year), "year")
}

export function formatAbsoluteDateTime(date: Date, includeTime = true): string {
  return new Intl.DateTimeFormat("ar-SA", {
    calendar: "gregory",
    dateStyle: "long",
    ...(includeTime ? { timeStyle: "short" as const } : {}),
    timeZone: "Asia/Riyadh",
  }).format(date)
}

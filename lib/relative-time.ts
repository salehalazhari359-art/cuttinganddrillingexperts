export function formatAbsoluteDateTime(date: Date, includeTime = false): string {
  return new Intl.DateTimeFormat("ar-SA", {
    calendar: "gregory",
    dateStyle: "long",
    ...(includeTime ? { timeStyle: "short" as const } : {}),
    timeZone: "Asia/Riyadh",
  }).format(date)
}

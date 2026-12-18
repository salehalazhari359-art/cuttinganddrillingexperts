"use client"

interface AnimatedCounterProps {
  value: number
  suffix?: string
}

export function AnimatedCounter({
  value,
  suffix = "",
}: AnimatedCounterProps) {
  return (
    <span aria-label={`${value}${suffix}`}>
      {value.toLocaleString("en-US")}
      {suffix}
    </span>
  )
}

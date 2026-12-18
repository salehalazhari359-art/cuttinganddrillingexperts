"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"

const ReviewsSection = dynamic(
  () => import("@/components/reviews/reviews-section").then((module) => module.ReviewsSection),
)
const ReviewForm = dynamic(
  () => import("@/components/reviews/reviews-section").then((module) => module.ReviewForm),
)

interface DeferredReviewSectionProps {
  section: "reviews" | "form"
}

export function DeferredReviewSection({ section }: DeferredReviewSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const element = sectionRef.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setIsVisible(true)
        observer.disconnect()
      },
      { rootMargin: "300px 0px" },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={sectionRef}>
      {isVisible ? (
        section === "reviews" ? <ReviewsSection /> : <ReviewForm />
      ) : (
        <div
          aria-hidden="true"
          className={section === "reviews" ? "min-h-[420px]" : "min-h-[300px]"}
        />
      )}
    </div>
  )
}

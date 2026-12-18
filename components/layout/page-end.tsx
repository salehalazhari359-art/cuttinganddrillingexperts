import type { ReactNode } from "react"
import { ReviewForm } from "@/components/reviews/reviews-section"
import { Footer } from "@/components/layout/footer"

export function PageEnd({ beforeFooter }: { beforeFooter?: ReactNode }) {
  return (
    <>
      <ReviewForm />
      {beforeFooter}
      <Footer />
    </>
  )
}

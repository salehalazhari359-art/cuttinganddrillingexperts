import { NextResponse, type NextRequest } from "next/server"

// Next.js writes the matched route path into the internal x-next-cache-tags
// header so the edge cache can index ISR responses. HTTP header values must be
// ASCII, so a dynamic segment with Arabic text (our /blog/<slug> pages) makes
// that write throw ERR_INVALID_CHAR and the page returns 500.
// Upstream: vercel/next.js#93142, fixed in #93167 (not in our Next version yet).
//
// Workaround: rewrite such paths with the segment percent-encoded twice, so the
// route param Next hands the page is ASCII ("%D9%82..."). normalizeBlogSlug()
// in lib/blog-content.ts decodes it once and the Firestore lookup is unchanged.
const RAW_NON_ASCII = /[^\x00-\x7F]/
const ENCODED_NON_ASCII = /%[89A-Fa-f][0-9A-Fa-f]/

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (RAW_NON_ASCII.test(pathname)) {
    const encodedPath = pathname
      .split("/")
      .map((segment) => (RAW_NON_ASCII.test(segment) ? encodeURIComponent(encodeURIComponent(segment)) : segment))
      .join("/")
    const url = request.nextUrl.clone()
    url.pathname = encodedPath
    return NextResponse.rewrite(url)
  }

  if (ENCODED_NON_ASCII.test(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.replace(/%/g, "%25")
    return NextResponse.rewrite(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/blog/((?=.*%[89A-Fa-f][0-9A-Fa-f]).*)"],
}

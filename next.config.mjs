import path from "node:path"

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    formats: ['image/avif', 'image/webp'],
    unoptimized: true,
  },
  serverExternalPackages: ["jose", "jwks-rsa"],
  turbopack: {
    resolveAlias: {
      "@firebase/firestore": "./node_modules/@firebase/firestore/dist/index.esm.js",
      "firebase/firestore": "./node_modules/@firebase/firestore/dist/index.esm.js",
      "@firebase/firestore/lite": "./node_modules/@firebase/firestore/dist/lite/index.browser.esm.js",
    },
  },
  webpack(config) {
    config.resolve.alias["@firebase/firestore"] = path.resolve("node_modules/@firebase/firestore/dist/index.esm.js")
    config.resolve.alias["firebase/firestore"] = path.resolve("node_modules/@firebase/firestore/dist/index.esm.js")
    config.resolve.alias["@firebase/firestore/lite"] = path.resolve("node_modules/@firebase/firestore/dist/lite/index.browser.esm.js")
    return config
  },
  async headers() {
    const cacheControl = "public, max-age=0, s-maxage=604800, stale-while-revalidate=604800, stale-if-error=604800"
    const blogCacheHeaders = [{ key: "Cache-Control", value: cacheControl }]
    const blogArticleCacheHeaders = [{
      key: "Cache-Control",
      value: "public, max-age=0, s-maxage=604800, stale-while-revalidate=604800, stale-if-error=604800",
    }]
    const sitemapCacheHeaders = [{
      key: "Cache-Control",
      value: "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    }]
    const videoSitemapCacheHeaders = [{
      key: "Cache-Control",
      value: "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800, stale-if-error=604800",
    }]

    return [
      { source: "/blog", headers: blogCacheHeaders },
      { source: "/blog/page/:page", headers: blogCacheHeaders },
      { source: "/blog/:slug", headers: blogArticleCacheHeaders },
      { source: "/sitemap.xml", headers: sitemapCacheHeaders },
      { source: "/video-sitemap.xml", headers: videoSitemapCacheHeaders },
    ]
  },
  typescript: {
    ignoreBuildErrors: true,
  },
}

export default nextConfig

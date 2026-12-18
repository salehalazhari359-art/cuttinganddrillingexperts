import { MetadataRoute } from 'next'
import { siteConfig } from '@/data/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/private/', '/admin/', '/blog-admin/'],
    },
    sitemap: [
      `${siteConfig.url}/sitemap.xml`,
      `${siteConfig.url}/image-sitemap.xml`,
      `${siteConfig.url}/video-sitemap.xml`,
    ],
  }
}
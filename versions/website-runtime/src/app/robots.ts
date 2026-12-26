import type { MetadataRoute } from 'next'
import { siteURL, indexable } from '@/lib/seo'
export const dynamic = 'force-dynamic'
export default function robots(): MetadataRoute.Robots {
  return indexable() ? { rules: { userAgent: '*', allow: '/', disallow: ['/super', '/api/'] }, sitemap: `${siteURL()}/sitemap.xml` } : { rules: { userAgent: '*', disallow: '/' } }
}

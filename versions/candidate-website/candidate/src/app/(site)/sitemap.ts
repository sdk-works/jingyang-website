import type { MetadataRoute } from 'next'
import { locales } from '@/lib/locales'
import { indexable } from '@/lib/seo'
import { buildSitemapEntries, publicSiteURL } from '@/lib/seo-policy.mjs'

export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexable()) return []
  const base = publicSiteURL()
  if (!base) return []
  const { content } = await import('@/lib/cms')
  const collections = ['products', 'projects', 'articles'] as const
  const docMap: Record<string, Record<string, { id: string; slug: string; updatedAt?: string }[]>> = {}
  for (const collection of collections) {
    docMap[collection] = {}
    for (const locale of locales) {
      const docs = await content(collection, locale, 10000)
      docMap[collection][locale] = docs.docs.map(doc => ({ id: String(doc.id), slug: doc.slug, updatedAt: doc.updatedAt }))
    }
  }
  return buildSitemapEntries(base, docMap, [...locales])
}

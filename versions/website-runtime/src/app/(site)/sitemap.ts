import type { MetadataRoute } from 'next'
import { content } from '@/lib/cms'
import { locales } from '@/lib/locales'
import { siteURL, indexable } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexable()) return []
  const result: MetadataRoute.Sitemap = []
  const base = siteURL()
  for (const locale of locales) {
    for (const path of ['', '/products', '/projects', '/articles', '/about', '/solutions', '/services', '/dealer', '/resources', '/technology', '/contact', '/privacy']) result.push({ url: `${base}/${locale}${path}`, alternates: { languages: Object.fromEntries(locales.map(l => [l === 'zh' ? 'zh-CN' : l, `${base}/${l}${path}`])) } })
    for (const collection of ['products', 'projects', 'articles'] as const) {
      const docs = await content(collection, locale, 10000)
      for (const doc of docs.docs) {
        const available = await Promise.all(locales.map(async l => (await content(collection, l, 10000)).docs.some(d => d.id === doc.id) ? l : null))
        result.push({ url: `${base}/${locale}/${collection}/${doc.slug}`, lastModified: doc.updatedAt, alternates: { languages: Object.fromEntries(available.filter(Boolean).map(l => [l === 'zh' ? 'zh-CN' : l!, `${base}/${l}/${collection}/${doc.slug}`])) } })
      }
    }
  }
  return result
}

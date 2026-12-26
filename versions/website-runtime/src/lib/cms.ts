import { cache } from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { isLocale, type Locale } from './locales'

export const cms = () => getPayload({ config })
export const settings = cache(async (locale: Locale) => {
  if (!isLocale(locale)) notFound()
  const site = await (await cms()).findGlobal({ slug: 'site-settings', locale, fallbackLocale: false })
  return { ...site, demoMode: process.env.WEBSITE_PREVIEW === 'true' }
})
export type ContentCollection = 'products' | 'projects' | 'articles'
export const content = cache(async <T extends ContentCollection>(collection: T, locale: Locale, limit = 100) => {
  if (!isLocale(locale)) notFound()
  return (await cms()).find({
  collection, locale, fallbackLocale: false, limit, depth: 1, overrideAccess: false,
  where: { and: [{ status: { equals: 'published' } }, {_status:{equals:'published'}}, { translated: { equals: true } }] },
  sort: collection === 'articles' ? '-publishedAt' : 'id',
}) })
export const entry = cache(async (collection: ContentCollection, locale: Locale, slug: string) => {
  if (!isLocale(locale)) notFound()
  const result = await (await cms()).find({ collection, locale, fallbackLocale: false, depth: 1, limit: 1, overrideAccess: false,
    where: { and: [{ slug: { equals: slug } }, { status: { equals: 'published' } }, {_status:{equals:'published'}}, { translated: { equals: true } }] } })
  return result.docs[0] || null
})

export function imageFor(doc: { image?: unknown; imagePath?: string | null }) {
  if (doc.image && typeof doc.image === 'object' && 'url' in doc.image && typeof doc.image.url === 'string') return doc.image.url
  return doc.imagePath || '/images/greenhouse.jpg'
}

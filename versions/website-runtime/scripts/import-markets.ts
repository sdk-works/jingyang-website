import { getPayload } from 'payload'
import config from '../src/payload.config'
import { t, dictionaries } from '../src/lib/translate'
import type { Locale } from '../src/lib/locales'

// Initialize missing translations only. Re-running never replaces an editor's translation.
// Back up the SQLite database before running this script on a deployed installation.
const payload = await getPayload({ config })
const markets: Locale[] = ['es', 'fr', 'ar', 'ru']
function translate(text: string, locale: Locale): string {
  return text.split(/\n\s*\n/).map(paragraph => {
    const result = t(paragraph, locale)
    if (!Object.hasOwn(dictionaries[locale] || {}, paragraph) && !['JINGYANG', 'Shandong Jingyang Greenhouse Technology Co., Ltd.'].includes(paragraph)) throw new Error(`Missing ${locale} translation: ${paragraph}`)
    return result
  }).join('\n\n')
}
try {
  for (const collection of ['products', 'projects', 'articles'] as const) {
    const english = await payload.find({ collection, locale: 'en', fallbackLocale: false, limit: 100 })
    for (const source of english.docs) for (const locale of markets) {
      const existing = await payload.findByID({ collection, id: source.id, locale, fallbackLocale: false })
      if (existing.title || existing.summary || existing.body) continue
      const data: Record<string, unknown> = { translated: true }
      for (const key of ['title', 'summary', 'body', 'location', 'crop', 'topic'] as const) {
        const value = (source as unknown as Record<string, unknown>)[key]
        if (typeof value === 'string' && value) data[key] = translate(value, locale)
      }
      if (source.seo?.title || source.seo?.description) data.seo = {
        title: source.seo.title ? translate(source.seo.title, locale) : undefined,
        description: source.seo.description ? translate(source.seo.description, locale) : undefined,
      }
      await payload.update({ collection, id: source.id, locale, data: data as never })
    }
  }
  const english = await payload.findGlobal({ slug: 'site-settings', locale: 'en', fallbackLocale: false })
  for (const locale of markets) {
    const existing = await payload.findGlobal({ slug: 'site-settings', locale, fallbackLocale: false })
    if (existing.about || existing.heroDescription) continue
    const data: Record<string, unknown> = {}
    for (const key of ['brand', 'companyName', 'tagline', 'address', 'heroTitle', 'heroDescription', 'about'] as const) {
      const value = english[key]
      if (value) data[key] = translate(value, locale)
    }
    data.seo = { title: translate(english.seo!.title!, locale), description: translate(english.seo!.description!, locale) }
    await payload.updateGlobal({ slug: 'site-settings', locale, data })
  }
  console.log('Initialized Spanish, French, Arabic and Russian content. Company and native-language review required before public launch.')
} finally { await payload.destroy() }

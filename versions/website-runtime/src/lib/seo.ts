import type { Metadata } from 'next'
import { locales, localeInfo, type Locale } from './locales'
export const siteURL = () => (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
export const indexable = () => process.env.SEO_INDEXABLE === 'true'
export function metadata(locale: Locale, title: string, description: string, path = '', translations: readonly Locale[] = locales): Metadata {
  const base = siteURL()
  return {
    title, description, metadataBase: new URL(base),
    robots: { index: indexable(), follow: indexable() },
    alternates: { canonical: `${base}/${locale}${path}`, languages: {
      ...Object.fromEntries(translations.map(language => [localeInfo[language].lang, `${base}/${language}${path}`])),
      ...(path === '' ? { 'x-default': `${base}/` } : {}),
    } },
    openGraph: { title, description, url: `${base}/${locale}${path}`, siteName: 'Jingyang Greenhouse', locale: localeInfo[locale].og, type: 'website' },
  }
}

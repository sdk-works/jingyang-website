import type { Metadata } from 'next'
import { locales, localeInfo, type Locale } from './locales'
import { DEFAULT_SITE_URL, hreflangKey, indexablePolicy, publicSiteURL } from './seo-policy.mjs'
export const siteURL = () => publicSiteURL() || DEFAULT_SITE_URL
export const indexable = () => indexablePolicy()
export function metadata(locale: Locale, title: string, description: string, path = '', translations: readonly Locale[] = locales): Metadata {
  const base = siteURL()
  const canIndex = indexable()
  return {
    title, description, metadataBase: new URL(base),
    robots: { index: canIndex, follow: canIndex },
    alternates: { canonical: `${base}/${locale}${path}`, languages: {
      ...Object.fromEntries(translations.map(language => [hreflangKey(language), `${base}/${language}${path}`])),
      ...(path === '' ? { 'x-default': `${base}/` } : {}),
    } },
    openGraph: { title, description, url: `${base}/${locale}${path}`, siteName: 'Jingyang Greenhouse', locale: localeInfo[locale].og, type: 'website' },
  }
}

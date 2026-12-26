export const locales = ['zh', 'en', 'es', 'fr', 'ar', 'ru'] as const
export type Locale = (typeof locales)[number]
export const localeInfo = {
  zh: { name: '简体中文', short: '中文', lang: 'zh-CN', dir: 'ltr', og: 'zh_CN' },
  en: { name: 'English', short: 'EN', lang: 'en', dir: 'ltr', og: 'en_US' },
  es: { name: 'Español', short: 'ES', lang: 'es', dir: 'ltr', og: 'es_ES' },
  fr: { name: 'Français', short: 'FR', lang: 'fr', dir: 'ltr', og: 'fr_FR' },
  ar: { name: 'العربية', short: 'عربي', lang: 'ar', dir: 'rtl', og: 'ar_SA' },
  ru: { name: 'Русский', short: 'RU', lang: 'ru', dir: 'ltr', og: 'ru_RU' },
} as const
export const isLocale = (value: string): value is Locale => locales.includes(value as Locale)
// Countries explicitly enabled for this first market expansion. Other countries use English.
export const countryLanguages: Readonly<Record<string, Locale>> = {
  CN: 'zh', TW: 'zh', HK: 'zh', MO: 'zh',
  ES: 'es', FR: 'fr', SA: 'ar', RU: 'ru',
}
export function detectLocale(saved?: string, acceptLanguage = '', country = ''): Locale {
  if (saved && isLocale(saved)) return saved
  // A recognized IP country takes precedence over browser language.
  const code = country.trim().toUpperCase()
  if (/^[A-Z]{2}$/.test(code) && !['XX', 'ZZ', 'T1'].includes(code)) return countryLanguages[code] || 'en'
  const preferences = acceptLanguage.split(',').map((entry, index) => {
    const [tag, ...params] = entry.trim().split(';')
    const q = params.find(p => p.trim().startsWith('q='))
    return { language: tag.toLowerCase().split('-')[0], quality: q ? Number(q.trim().slice(2)) : 1, index }
  }).filter(p => Number.isFinite(p.quality) && p.quality > 0 && p.quality <= 1)
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
  for (const pref of preferences) if (isLocale(pref.language)) return pref.language
  return 'en'
}
export function languagePath(path: string, target: Locale) {
  const parts = path.split('/')
  if (isLocale(parts[1] || '')) parts[1] = target
  else parts.splice(1, 0, target)
  return parts.join('/') || `/${target}`
}

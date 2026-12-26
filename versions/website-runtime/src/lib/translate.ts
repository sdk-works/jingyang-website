import es from './translations/es.json'
import fr from './translations/fr.json'
import ar from './translations/ar.json'
import ru from './translations/ru.json'
import type { Locale } from './locales'

export const dictionaries: Partial<Record<Locale, Record<string, string>>> = { es, fr, ar, ru }
export function t(text: string, locale: Locale): string {
  return dictionaries[locale]?.[text] ?? text
}
// Translate known display strings only; identifiers, URLs and object keys stay stable.
export function localizeTree<T>(value: T, locale: Locale): T {
  if (typeof value === 'string') return t(value, locale) as T
  if (Array.isArray(value)) return value.map(item => localizeTree(item, locale)) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, localizeTree(item, locale)])) as T
  return value
}

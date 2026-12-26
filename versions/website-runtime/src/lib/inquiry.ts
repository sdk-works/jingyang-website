import { isLocale } from './locales'
export function parseInquiry(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const fields = input as Record<string, unknown>
  const read = (name: string, max: number) => typeof fields[name] === 'string' ? (fields[name] as string).trim().slice(0, max) : ''
  if (read('website', 100)) return 'spam' as const
  const data = { name: read('name', 180), email: read('email', 254), company: read('company', 180), country: read('country', 180), phone: read('phone', 180), area: read('area', 180), crop: read('crop', 180), message: read('message', 5000), locale: typeof fields.locale === 'string' && isLocale(fields.locale) ? fields.locale : 'en' }
  const phoneKey = data.phone.replace(/\D/g, '')
  if (!data.name || phoneKey.length < 5 || phoneKey.length > 20 || !/^[+\d\s().-]+$/.test(data.phone)) return null
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return null
  return { ...data, phoneKey }
}

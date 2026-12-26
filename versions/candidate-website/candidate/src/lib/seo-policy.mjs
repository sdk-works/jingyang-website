// Pure, dependency-free SEO policy shared by Next config, robots, sitemap and tests.
// Indexing stays fail-closed: SEO_INDEXABLE=true is honored only with a valid public HTTPS origin.
export const NOINDEX_VALUE = 'noindex, nofollow'
export const DEFAULT_SITE_URL = 'http://localhost:3000'
export const PUBLIC_SECTIONS = [
  'products', 'projects', 'articles', 'about', 'solutions',
  'services', 'dealer', 'resources', 'technology', 'contact', 'privacy',
]
export const PUBLIC_DETAIL_SECTIONS = ['products', 'projects', 'articles']
export const PRIVATE_PREFIXES = ['/super', '/api', '/preview']
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'])

// True for local/private/link-local literals and single-label hostnames that must never open indexing.
function isNonPublicHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.+$/, '')
  if (!host) return true
  if (LOCAL_HOSTS.has(host) || host.endsWith('.localhost')) return true
  if (host.startsWith('[') && host.endsWith(']')) {
    const v6 = host.slice(1, -1)
    return v6 === '::' || v6 === '::1' || v6.startsWith('fc') || v6.startsWith('fd') ||
      /^fe[89ab]/.test(v6) || v6.startsWith('::ffff:') || v6.startsWith('::127.')
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4) {
    const [a, b] = ipv4.slice(1).map(Number)
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true
    if (a === 100 && b >= 64 && b <= 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 198 && (b === 18 || b === 19)) return true
    return false
  }
  return !host.includes('.')
}

export function publicSiteURL(raw = process.env.NEXT_PUBLIC_SERVER_URL) {
  if (!raw || typeof raw !== 'string') return null
  let parsed
  try { parsed = new URL(raw.trim()) } catch { return null }
  if (parsed.protocol !== 'https:') return null
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return null
  if (isNonPublicHost(parsed.hostname)) return null
  return parsed.origin + parsed.pathname.replace(/\/+$/, '')
}

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {boolean}
 */
export function indexablePolicy(env = process.env) {
  return env.SEO_INDEXABLE === 'true' && publicSiteURL(env.NEXT_PUBLIC_SERVER_URL || '') !== null
}

export function isPrivatePath(pathname) {
  const path = String(pathname || '')
  return PRIVATE_PREFIXES.some(prefix => path === prefix || path.startsWith(`${prefix}/`))
}

export function hreflangKey(locale) {
  return locale === 'zh' ? 'zh-CN' : locale
}

export function localeAlternates(base, path, localeList, includeXDefault = true) {
  const languages = Object.fromEntries(localeList.map(locale => [hreflangKey(locale), `${base}/${locale}${path}`]))
  if (includeXDefault && path === '') languages['x-default'] = `${base}/`
  return languages
}

export function robotRules(canIndex, base = publicSiteURL()) {
  const safeBase = base ? publicSiteURL(base) : null
  if (!canIndex || !safeBase) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: [...PRIVATE_PREFIXES] },
    sitemap: `${safeBase}/sitemap.xml`,
  }
}

export function privateNoindexHeaders() {
  return [
    { source: '/super/:path*', headers: [
      { key: 'X-Robots-Tag', value: NOINDEX_VALUE },
      { key: 'Cache-Control', value: 'private, no-store' },
    ] },
    { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: NOINDEX_VALUE }] },
    { source: '/preview/:path*', headers: [
      { key: 'X-Robots-Tag', value: NOINDEX_VALUE },
      { key: 'Cache-Control', value: 'private, no-store' },
    ] },
  ]
}

export function sitemapPaths() {
  return ['', ...PUBLIC_SECTIONS.map(section => `/${section}`)]
}

/**
 * @typedef {{ url: string, alternates: { languages: Record<string, string> }, lastModified?: Date }} SitemapEntry
 */
// Builds public sitemap entries from the published-document map supplied by the CMS layer.
// docMap: { products: { zh: [{id, slug, updatedAt}], ... }, ... }
/**
 * @param {string} base
 * @param {Record<string, Record<string, { id: string, slug: string, updatedAt?: string }[]>>} docMap
 * @param {readonly string[]} [localeList]
 * @returns {SitemapEntry[]}
 */
export function buildSitemapEntries(base, docMap, localeList = ['zh', 'en', 'es', 'fr', 'ar', 'ru']) {
  const normalized = publicSiteURL(base)
  if (!normalized) return []
  base = normalized
  /** @type {SitemapEntry[]} */
  const entries = []
  for (const locale of localeList) {
    for (const path of sitemapPaths()) {
      if (isPrivatePath(path)) continue
      entries.push({ url: `${base}/${locale}${path}`, alternates: { languages: localeAlternates(base, path, localeList) } })
    }
    for (const collection of PUBLIC_DETAIL_SECTIONS) {
      const docs = docMap?.[collection]?.[locale] || []
      for (const doc of docs) {
        const path = `/${collection}/${doc.slug}`
        if (isPrivatePath(path)) continue
        const available = localeList.filter(lang => (docMap?.[collection]?.[lang] || []).some(item => item.id === doc.id))
        const entry = { url: `${base}/${locale}${path}`, alternates: { languages: localeAlternates(base, path, available, false) } }
        if (doc.updatedAt) {
          const date = new Date(doc.updatedAt)
          if (!Number.isNaN(date.getTime())) entry.lastModified = date
        }
        entries.push(entry)
      }
    }
  }
  return entries
}

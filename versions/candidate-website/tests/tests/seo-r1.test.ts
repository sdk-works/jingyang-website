import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NextRequest } from 'next/server'
import { metadata, indexable, siteURL } from '../src/lib/seo'
import robots from '../src/app/robots'
import sitemap from '../src/app/(site)/sitemap'
import nextConfig from '../next.config.mjs'
import { proxy } from '../src/proxy'
import { hasPermission, allPermissions } from '../src/lib/permissions'
import { inquiryDashboard, recordNewInquiry } from '../src/lib/customer-notifications'
import { validateTranslation, sourceHash, translationSource } from '../src/lib/translation'
import { normalizeEditorial, richTextEntries, translatedRichText } from '../src/lib/editorial'
import { changedFields } from '../src/lib/audit'

const envKeys = ['SEO_INDEXABLE', 'NEXT_PUBLIC_SERVER_URL']
const savedEnv = Object.fromEntries(envKeys.map(key => [key, process.env[key]]))
function setEnv(values: Record<string, string | undefined>) {
  for (const key of envKeys) {
    if (values[key] === undefined) delete process.env[key]
    else process.env[key] = values[key]
  }
}
function restoreEnv() { setEnv(savedEnv) }

test('R1-01 indexing fails closed when SEO_INDEXABLE=true but no valid public site URL is configured', async () => {
  try {
    setEnv({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: undefined })
    assert.equal(indexable(), false, 'SEO_INDEXABLE=true without NEXT_PUBLIC_SERVER_URL must stay non-indexable')
    assert.deepEqual(robots().rules, { userAgent: '*', disallow: '/' })
    assert.equal(siteURL(), 'http://localhost:3000')
    const meta = metadata('zh', 'T', 'D', '/products')
    const robotsMeta = meta.robots as { index?: boolean; follow?: boolean }
    assert.equal(robotsMeta.index, false)
    assert.equal(robots().sitemap, undefined)
    const s = await sitemap()
    assert.deepEqual(s, [], 'sitemap must stay empty when public site URL is missing')
    // Even a malformed configured URL must not open indexing or leak localhost in canonical/sitemap.
    setEnv({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: 'example.com' })
    assert.equal(indexable(), false)
    setEnv({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: 'https://localhost:3000' })
    assert.equal(indexable(), false)
    setEnv({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: 'http://www.jyaigreenhouse.com' })
    assert.equal(indexable(), false, 'non-HTTPS origin must not open indexing')
  } finally { restoreEnv() }
})

test('R1-02 robots blocks all private prefixes and only publishes a sitemap when indexable', async () => {
  try {
    setEnv({ SEO_INDEXABLE: 'false', NEXT_PUBLIC_SERVER_URL: 'https://www.jyaigreenhouse.com' })
    assert.equal(siteURL(), 'https://www.jyaigreenhouse.com')
    const blocked = robots() as { rules: { disallow: string | string[] }, sitemap?: string }
    assert.equal(blocked.sitemap, undefined)
    assert.equal(blocked.rules.disallow, '/')
    const meta = metadata('en', 'T', 'D', '/products')
    const robotsMeta = meta.robots as { index?: boolean; follow?: boolean }
    assert.equal(robotsMeta.index, false)
    assert.equal(robotsMeta.follow, false)

    setEnv({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: 'https://www.jyaigreenhouse.com/' })
    assert.equal(indexable(), true)
    const allowed = robots() as { rules: { allow: string, disallow: string[] }, sitemap?: string }
    assert.equal(allowed.rules.allow, '/')
    for (const prefix of ['/super', '/api', '/preview']) {
      assert.ok(allowed.rules.disallow.includes(prefix), `robots must disallow ${prefix}`)
    }
    assert.equal(allowed.sitemap, 'https://www.jyaigreenhouse.com/sitemap.xml')
    const policy = await import('../src/lib/seo-policy.mjs')
    assert.equal(policy.isPrivatePath('/super/collections/articles'), true)
    assert.equal(policy.isPrivatePath('/api/users/login'), true)
    assert.equal(policy.isPrivatePath('/preview/articles/1'), true)
    assert.equal(policy.isPrivatePath('/superstar'), false, 'private check must not overblock public paths')
    assert.equal(policy.sitemapPaths().length, 12)
    for (const path of policy.sitemapPaths()) assert.equal(policy.isPrivatePath(path), false)
  } finally { restoreEnv() }
})

test('R1-03 private routes carry HTTP X-Robots-Tag noindex, nofollow', async () => {
  const headers = await (nextConfig.headers as () => Promise<any[]>)()
  const bySource = new Map(headers.map((entry: any) => [entry.source, entry.headers]))
  const noindex = (prefix: string) => {
    const rule = [...bySource.entries()].find(([source]) => source === prefix || source === `${prefix}/:path*`)
    return rule?.[1]?.some((h: any) => h.key.toLowerCase() === 'x-robots-tag' && h.value === 'noindex, nofollow')
  }
  for (const prefix of ['/super', '/api', '/preview']) {
    assert.equal(noindex(prefix), true, `missing X-Robots-Tag noindex on ${prefix}`)
  }
  const policy = await import('../src/lib/seo-policy.mjs')
  assert.deepEqual(policy.privateNoindexHeaders().map((r: any) => r.source), ['/super/:path*', '/api/:path*', '/preview/:path*'])
})

test('R1-04 canonical, hreflang and x-default stay consistent and exclude non-translated detail languages', async () => {
  try {
    setEnv({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: 'https://www.jyaigreenhouse.com' })
    const home = metadata('zh', 'Home', 'Desc')
    assert.equal(home.alternates?.canonical, 'https://www.jyaigreenhouse.com/zh')
    assert.equal(home.alternates?.languages?.['x-default'], 'https://www.jyaigreenhouse.com/')
    assert.equal(home.alternates?.languages?.['zh-CN'], 'https://www.jyaigreenhouse.com/zh')
    assert.equal(home.alternates?.languages?.['en'], 'https://www.jyaigreenhouse.com/en')
    assert.equal(Object.keys(home.alternates?.languages || {}).length, 7)
    const detail = metadata('en', 'Detail', 'Desc', '/products/glass-greenhouse', ['en', 'zh'] as any)
    assert.deepEqual(Object.keys(detail.alternates?.languages || {}).sort(), ['en', 'zh-CN'])
    assert.equal(detail.alternates?.canonical, 'https://www.jyaigreenhouse.com/en/products/glass-greenhouse')
    assert.equal(detail.alternates?.languages?.['x-default'], undefined)

    const policy = await import('../src/lib/seo-policy.mjs')
    const entries = policy.buildSitemapEntries('https://www.jyaigreenhouse.com', {
      products: { zh: [{ id: 'p1', slug: 'glass', updatedAt: '2026-12-25T00:00:00.000Z' }], en: [{ id: 'p1', slug: 'glass', updatedAt: '2026-12-25T00:00:00.000Z' }] },
      projects: {}, articles: {},
    })
    const homeEntry = entries.find((e: any) => e.url === 'https://www.jyaigreenhouse.com/zh')
    assert.ok(homeEntry)
    assert.equal(homeEntry.alternates.languages['x-default'], 'https://www.jyaigreenhouse.com/')
    assert.equal(homeEntry.alternates.languages['zh-CN'], 'https://www.jyaigreenhouse.com/zh')
    const detailEntry = entries.find((e: any) => e.url === 'https://www.jyaigreenhouse.com/zh/products/glass')
    assert.ok(detailEntry)
    assert.deepEqual(Object.keys(detailEntry.alternates.languages).sort(), ['en', 'zh-CN'])
    assert.ok(detailEntry.lastModified)
    assert.equal(detailEntry.lastModified.toISOString(), '2026-12-25T00:00:00.000Z')
    assert.equal(entries.length, 12 * 6 + 1 * 2)
  } finally { restoreEnv() }
})

test('REG-01 proxy unknown path returns 404 with noindex headers', async () => {
  const response = await proxy(new NextRequest('https://www.jyaigreenhouse.com/unknown-private'))
  assert.equal(response.status, 404)
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow')
  assert.doesNotMatch(await response.text(), /<script/)
})

test('REG-02 rich-text XSS escaping, translation review, editorial draft and audit redaction', async () => {
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { default: ContentBody } = await import('../src/components/ContentBody')
  const text = (value: string) => ({ type: 'text', version: 1, text: value, format: 0, detail: 0, mode: 'normal', style: '' })
  const rich = { root: { type: 'root', version: 1, children: [
    { type: 'heading', version: 1, tag: 'h2', children: [text('参数表')] },
    { type: 'paragraph', version: 1, children: [text('<img src=x onerror=alert(1)>')] },
  ] } }
  const html = renderToStaticMarkup(createElement(ContentBody as any, { doc: { bodyRich: rich } }))
  assert.match(html, /&lt;img/); assert.doesNotMatch(html, /<img src=x/); assert.doesNotMatch(html, /<script/)
  assert.deepEqual(validateTranslation({ title: '跨度8米' }, { title: 'Span 8 m' }), [])
  assert.ok(validateTranslation({ title: '跨度8米' }, { title: 'Span 9 m' }).length > 0)
  assert.ok(validateTranslation({ title: '跨度8米' }, { title: '跨度8米' }).some(e => e.includes('中文')))
  assert.equal(sourceHash(translationSource({ title: '温室', password: 'x' })), sourceHash(translationSource({ title: '温室', password: 'y', status: 'published' })))
  const keys = Object.keys(richTextEntries(rich)).sort()
  assert.deepEqual(keys, ['.root.children.0.children.0.text', '.root.children.1.children.0.text'])
  assert.equal(translatedRichText(rich, { '.root.children.0.children.0.text': 'Specs', '.root.children.1.children.0.text': 'Safe text' }).root.children[0].children[0].text, 'Specs')
  assert.throws(() => translatedRichText(rich, {}), /结构/)
  assert.equal(normalizeEditorial({ data: { bodyRich: rich, _status: 'draft', status: 'published' }, req: { context: {} } }).status, 'draft')
  assert.deepEqual(changedFields({ title: 'old' }, { title: 'new', password: 'REDACTED_ARCHIVE_SECRET', message: 'customer' }), ['title'])
})

test('REG-03 customer follow-up permissions and durable notification queue entry', async () => {
  assert.equal(hasPermission({ email: 'admin@jyaigreenhouse.com', permissions: [] } as any, 'inquiries'), true)
  assert.equal(hasPermission({ email: 'editor@example.invalid', permissions: ['content'] } as any, 'inquiries'), false)
  const created: any[] = []
  const fakePayload = {
    create: async ({ collection, data }: any) => { created.push({ collection, data }); return { id: 42, ...data } },
    count: async () => ({ totalDocs: 1 }),
    find: async () => ({ docs: [{ id: 7, name: 'Test', owner: 'staff', nextContactAt: '2026-12-25T00:00:00Z', stage: 'new' }] }),
  }
  const denied = await inquiryDashboard({ user: { email: 'editor@example.invalid', permissions: ['content'] }, payload: fakePayload })
  assert.equal(denied.status, 403)
  const doc = await recordNewInquiry({ req: { context: {}, payload: fakePayload }, doc: { id: 42 }, operation: 'create' })
  assert.equal(doc?.id, 42)
  assert.equal(created.length, 1)
  assert.equal(created[0].collection, 'customer-notifications')
  assert.deepEqual({ key: created[0].data.key, kind: created[0].data.kind, status: created[0].data.status }, { key: 'new:42', kind: 'new', status: 'pending' })
  const ok = await inquiryDashboard({ user: { email: 'admin@jyaigreenhouse.com', permissions: [] }, payload: fakePayload })
  assert.equal(ok.status, 200)
  assert.equal(ok.headers.get('cache-control'), 'private, no-store')
  assert.equal((await ok.json()).newCount, 1)
  assert.equal(allPermissions.includes('users'), true)
})

test('REG-04 version restore configuration is enabled with 30-version history', () => {
  const config = readFileSync(new URL('../src/payload.config.ts', import.meta.url), 'utf8')
  assert.match(config, /versions:\s*\{\s*drafts:\s*true,\s*maxPerDoc:\s*30/)
  assert.match(config, /recordNewInquiry/)
  const script = readFileSync(new URL('../scripts/customer-notifications.ts', import.meta.url), 'utf8')
  assert.match(script, /WAITING_MAIL_CONFIG/)
  assert.match(script, /status:\s*'cancelled'/)
})

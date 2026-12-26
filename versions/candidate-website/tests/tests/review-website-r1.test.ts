import test from 'node:test'
import assert from 'node:assert/strict'
import { publicSiteURL, indexablePolicy, buildSitemapEntries, robotRules } from '../src/lib/seo-policy.mjs'

test('REV-WEB-01 indexing policy rejects loopback, private, link-local and trailing-dot localhost origins', () => {
  const rejected = [
    'https://localhost.',
    'https://127.0.0.1',
    'https://127.0.0.2',
    'https://0.0.0.0',
    'https://10.0.0.5',
    'https://172.16.0.1',
    'https://192.168.1.10',
    'https://169.254.1.1',
    'https://[::1]',
    'https://[fd00::1]',
    'https://[fe80::1]',
    'https://user@example.com',
    'https://example.com/path?x=1',
    'http://www.jyaigreenhouse.com',
  ]
  for (const url of rejected) {
    assert.equal(publicSiteURL(url), null, `must reject non-public origin ${url}`)
    assert.equal(indexablePolicy({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: url }), false, `must not open indexing for ${url}`)
  }
  const accepted = [
    ['https://www.jyaigreenhouse.com', 'https://www.jyaigreenhouse.com'],
    ['https://www.jyaigreenhouse.com/', 'https://www.jyaigreenhouse.com'],
    ['https://www.jyaigreenhouse.com/about/', 'https://www.jyaigreenhouse.com/about'],
  ]
  for (const [url, expected] of accepted) {
    assert.equal(publicSiteURL(url), expected, `must accept public HTTPS origin ${url}`)
    assert.equal(indexablePolicy({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: url }), true)
  }
  assert.equal(indexablePolicy({ SEO_INDEXABLE: 'false', NEXT_PUBLIC_SERVER_URL: 'https://www.jyaigreenhouse.com' }), false)
})

test('REV-WEB-02 buildSitemapEntries normalizes trailing-slash base and rejects non-public bases', () => {
  const entries = buildSitemapEntries('https://www.jyaigreenhouse.com/', {
    products: { zh: [{ id: 'p1', slug: 'glass' }], en: [{ id: 'p1', slug: 'glass' }] },
    projects: {}, articles: {},
  })
  assert.ok(entries.length > 0)
  for (const entry of entries) {
    assert.ok(entry.url.startsWith('https://www.jyaigreenhouse.com/zh') ||
      entry.url.startsWith('https://www.jyaigreenhouse.com/en') ||
      /^https:\/\/www\.jyaigreenhouse\.com\/(zh|en|es|fr|ar|ru)(\/|$)/.test(entry.url), `unexpected url ${entry.url}`)
    assert.ok(!entry.url.includes('.com//'), 'base must not produce double slashes')
    for (const alt of Object.values(entry.alternates.languages)) {
      assert.match(String(alt), /^https:\/\/www\.jyaigreenhouse\.com\//)
      assert.ok(!String(alt).includes('.com//'))
    }
  }
  assert.deepEqual(buildSitemapEntries('https://localhost.', { products: {}, projects: {}, articles: {} }), [])
  assert.deepEqual(buildSitemapEntries('https://127.0.0.2', { products: {}, projects: {}, articles: {} }), [])
  assert.deepEqual(buildSitemapEntries('http://www.jyaigreenhouse.com', { products: {}, projects: {}, articles: {} }), [])
})

test('REV-WEB-03 indexablePolicy evaluates only the supplied env; robotRules normalizes and rejects unsafe bases', () => {
  const saved = process.env.NEXT_PUBLIC_SERVER_URL
  try {
    process.env.NEXT_PUBLIC_SERVER_URL = 'https://www.jyaigreenhouse.com'
    assert.equal(indexablePolicy({ SEO_INDEXABLE: 'true' }), false, 'must not fall back to process.env URL')
    assert.equal(indexablePolicy({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: '' }), false)
    assert.equal(indexablePolicy({ SEO_INDEXABLE: 'true', NEXT_PUBLIC_SERVER_URL: 'https://localhost.' }), false)
    assert.deepEqual(robotRules(true, 'https://localhost.'), { rules: { userAgent: '*', disallow: '/' } })
    assert.deepEqual(robotRules(true, 'https://127.0.0.2'), { rules: { userAgent: '*', disallow: '/' } })
    assert.deepEqual(robotRules(true, 'https://www.jyaigreenhouse.com/'), {
      rules: { userAgent: '*', allow: '/', disallow: ['/super', '/api', '/preview'] },
      sitemap: 'https://www.jyaigreenhouse.com/sitemap.xml',
    })
  } finally {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_SERVER_URL
    else process.env.NEXT_PUBLIC_SERVER_URL = saved
  }
})

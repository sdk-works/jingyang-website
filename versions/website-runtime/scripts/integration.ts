import assert from 'node:assert/strict'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const base = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
const payload = await getPayload({ config })
const marker = `qa-${Date.now()}`
let productID: number | undefined
try {
  const redirect = await fetch(base, { redirect: 'manual', headers: { 'accept-language': 'zh-CN,zh;q=0.9' } })
  assert.equal(redirect.status, 307)
  assert.equal(new URL(redirect.headers.get('location')!, base).pathname, '/zh')
  const saved = await fetch(base, { redirect: 'manual', headers: { 'accept-language': 'zh-CN', cookie: 'site-language=en' } })
  assert.equal(new URL(saved.headers.get('location')!, base).pathname, '/en')
  const en = await fetch(`${base}/en`, { headers: { cookie: 'site-language=zh' }, redirect: 'manual' })
  assert.equal(en.status, 200)
  assert.match(await en.text(), /<html lang="en"/)
  assert.equal((await fetch(`${base}/de`)).status, 404)
  for (const locale of ['es', 'fr', 'ar', 'ru']) {
    const response = await fetch(`${base}/${locale}`, { headers: { cookie: 'site-language=zh' } })
    assert.equal(response.status, 200)
    const html = await response.text()
    assert.ok(html.includes(`<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}"`))
    assert.ok(html.includes(`href="${base}/${locale}"`))
    assert.equal((await fetch(`${base}/${locale}/products/wenlo-glass`)).status, 200)
    assert.equal((await fetch(`${base}/${locale}/technology`)).status, 200)
  }
  assert.match(await (await fetch(`${base}/robots.txt`)).text(), /Disallow: \//)
  const sitemap = await (await fetch(`${base}/sitemap.xml`)).text()
  assert.ok(!sitemap.includes('<loc>'), 'Preview must not publish sitemap URLs')

  const product = await payload.create({ collection: 'products', locale: 'zh', data: { title: 'QA 测试产品', slug: marker, status: 'published', translated: true, demo: true, summary: '用于验证后台与前台联通，测试后自动删除。', body: '这条数据只用于后台发布和语言审核验证。', category: 'structure' } })
  productID = product.id
  assert.equal((await fetch(`${base}/zh/products/${marker}`)).status, 200)
  assert.equal((await fetch(`${base}/en/products/${marker}`)).status, 404)
  await payload.update({ collection: 'products', id: product.id, locale: 'en', data: { title: 'QA publication test', summary: 'Temporary integration test record.', body: 'A temporary record to verify reviewed translations.', translated: true } })
  const detail = await (await fetch(`${base}/en/products/${marker}`)).text()
  assert.match(detail, /QA publication test/)
  assert.ok(/hreflang="zh-CN"/i.test(detail), 'Reviewed translations must have hreflang links')
  await payload.update({ collection: 'products', id: product.id, data: { status: 'draft' } })
  assert.equal((await fetch(`${base}/zh/products/${marker}`)).status, 404)

  const origin = new URL(base).origin
  const fields = { name: marker, phone: `+999 ${String(Date.now()).slice(-10)}`, locale: 'ar' }
  const post = (data: unknown, customOrigin = origin) => fetch(`${base}/api/inquiry`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: customOrigin }, body: JSON.stringify(data) })
  assert.equal((await post({ ...fields, phone: '' })).status, 400)
  assert.equal((await post(fields, 'https://untrusted.invalid')).status, 403)
  assert.equal((await post(fields)).status, 200)
  const inquiries = await payload.find({ collection: 'inquiries', where: { name: { equals: fields.name } } })
  assert.equal(inquiries.totalDocs, 1)
  assert.equal(inquiries.docs[0].phone, fields.phone)
  assert.ok(!inquiries.docs[0].message)
  assert.ok(!inquiries.docs[0].email)
  assert.equal(inquiries.docs[0].locale, 'ar')
  assert.equal((await post({ ...fields, phone: fields.phone.replaceAll(' ', '-') })).status, 429)
  assert.equal((await fetch(`${base}/api/inquiries`)).status, 403)
  assert.equal((await fetch(`${base}/api/inquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields) })).status, 403)
  console.log('PASS: language redirect, explicit locale, metadata, preview crawl rules, CMS publication, translation visibility, draft protection, inquiry persistence, validation and access control.')
} finally {
  if (productID !== undefined) await payload.delete({ collection: 'products', id: productID })
  const inquiries = await payload.find({ collection: 'inquiries', where: { name: { equals: marker } } })
  for (const inquiry of inquiries.docs) await payload.delete({ collection: 'inquiries', id: inquiry.id })
  await payload.destroy()
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { detectLocale, languagePath } from '../src/lib/locales'
import { parseInquiry } from '../src/lib/inquiry'

test('explicit choice overrides browser language and IP country', () => {
  assert.equal(detectLocale('en', 'zh-CN,zh;q=0.9', 'CN'), 'en')
  assert.equal(detectLocale('zh', 'en-US,en;q=0.9', 'US'), 'zh')
})
test('browser preferences honor quality and exclude q=0', () => {
  assert.equal(detectLocale(undefined, 'zh;q=0.2,en;q=0.9'), 'en')
  assert.equal(detectLocale(undefined, 'en;q=0,zh;q=0.9'), 'zh')
  assert.equal(detectLocale(undefined, 'fr,es;q=0.8', 'HK'), 'zh')
  assert.equal(detectLocale(undefined, 'fr', 'FR'), 'fr')
  assert.equal(detectLocale('invalid', 'en-GB', 'CN'), 'zh')
})
test('language switch retains product slug', () => {
  assert.equal(languagePath('/zh/products/glass-greenhouse', 'en'), '/en/products/glass-greenhouse')
})
test('inquiry requires only name and a valid international phone number', () => {
  const valid = { name: 'Demo', phone: '+86 138 0000 0000', locale: 'zh' }
  assert.equal(parseInquiry({ ...valid, name: '  ' }), null)
  assert.equal(parseInquiry({ ...valid, phone: '' }), null)
  assert.equal(parseInquiry({ ...valid, phone: 'not-a-phone' }), null)
  assert.equal(parseInquiry({ ...valid, phone: '123' }), null)
  assert.equal(parseInquiry({ ...valid, website: 'spam.invalid' }), 'spam')
  const parsed = parseInquiry(valid)
  assert.ok(parsed && parsed !== 'spam')
  assert.equal(parsed.phone, valid.phone)
  assert.equal(parsed.phoneKey, '8613800000000')
  assert.equal(parsed.message, '')
  assert.equal(parsed.email, '')
  assert.equal(parsed.country, '')
  assert.equal('consent' in parsed, false)
  for (const phone of ['+34 (612) 345-678', '+7 999 123 45 67', '13800000000']) {
    assert.ok(parseInquiry({ ...valid, phone }))
  }
  const withMessage = parseInquiry({ ...valid, message: 'Hi' })
  assert.ok(withMessage && withMessage !== 'spam')
  assert.equal(withMessage.message, 'Hi')
  for (const locale of ['es', 'fr', 'ar', 'ru']) {
    const translated = parseInquiry({ ...valid, locale })
    assert.ok(translated && translated !== 'spam')
    assert.equal(translated.locale, locale)
  }
})

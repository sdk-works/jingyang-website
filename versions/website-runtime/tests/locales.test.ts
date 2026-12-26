import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NextRequest } from 'next/server'
import { proxy } from '../src/proxy'
import { locales, localeInfo, detectLocale, languagePath } from '../src/lib/locales'
import { dictionaries } from '../src/lib/translate'
import { copy } from '../src/lib/copy'
import { structure, navigation } from '../src/lib/structure'
import { principlesCopy } from '../src/lib/greenhouse-principles'
import { metadata } from '../src/lib/seo'

test('IP countries outrank browser preferences; saved selection outranks countries', () => {
  for (const [country, language] of Object.entries({ CN:'zh', HK:'zh', ES:'es', FR:'fr', SA:'ar', RU:'ru', US:'en', DE:'en' })) {
    assert.equal(detectLocale(undefined, 'zh-CN,en;q=0.8', country), language)
    assert.equal(detectLocale('fr', 'en', country), 'fr')
  }
  assert.equal(detectLocale(undefined, 'ru', ' sa '), 'ar')
  for (const country of ['', 'XX', 'ZZ', 'T1', 'invalid']) assert.equal(detectLocale(undefined,'fr-FR,es;q=0.8',country), 'fr')
})
test('language switch retains slug and all new languages expose independent SEO URLs', () => {
  for (const locale of locales) {
    assert.equal(languagePath('/ar/products/wenlo-glass', locale), `/${locale}/products/wenlo-glass`)
    const seo = metadata(locale, 'Example', 'Example', '/products')
    assert.equal(Object.keys(seo.alternates!.languages!).length, 6)
    assert.equal(seo.alternates!.canonical, `http://localhost:3000/${locale}/products`)
    assert.equal(seo.openGraph!.locale, localeInfo[locale].og)
  }
})
test('proxy trusts only configured gateway country and never redirects an explicit language URL', async () => {
  const original = process.env.GEO_COUNTRY_HEADER
  try {
    process.env.GEO_COUNTRY_HEADER='x-test-country'
    for (const [country, locale] of Object.entries({ ES:'es', FR:'fr', SA:'ar', RU:'ru', CN:'zh', US:'en' })) {
      const response = await proxy(new NextRequest('https://example.com/?campaign=test', {headers:{'x-test-country':country,'accept-language':'en-US'}}))
      assert.equal(response.status,307)
      assert.equal(response.headers.get('location'), `https://example.com/${locale}?campaign=test`)
      assert.match(response.headers.get('cache-control')!, /no-store/)
    }
    const manual = await proxy(new NextRequest('https://example.com/',{headers:{'x-test-country':'SA',cookie:'site-language=es'}}))
    assert.equal(manual.headers.get('location'),'https://example.com/es')
    const direct = await proxy(new NextRequest('https://example.com/fr/products/wenlo-glass',{headers:{'x-test-country':'SA'}}))
    assert.equal(direct.status,200)
    assert.equal(direct.headers.get('x-middleware-request-x-site-locale'),'fr')
    delete process.env.GEO_COUNTRY_HEADER
    const noGateway = await proxy(new NextRequest('https://example.com/',{headers:{'x-test-country':'SA','accept-language':'ru'}}))
    assert.equal(noGateway.headers.get('location'),'https://example.com/ru')
  } finally { if (original === undefined) delete process.env.GEO_COUNTRY_HEADER; else process.env.GEO_COUNTRY_HEADER=original }
})
test('four translation dictionaries cover public copy, navigation, diagrams and seeded CMS content', () => {
  const english = { copy:copy('en'), structure:structure('en'), principles:principlesCopy('en'), navigation:navigation('en') }
  const cms = JSON.parse(readFileSync('research/cms-source-en.json','utf8'))
  const inline: string[] = JSON.parse(readFileSync('research/inline-source.json','utf8'))
  const displayStrings = new Set(inline.filter(s=>!s.startsWith('/')))
  const technical = new Set(['design','manufacturing','construction','support','vegetables','fruit','flowers','seedlings','film','solar','glass','project-1'])
  function collect(value: unknown) {
    if (typeof value==='string' && value && !value.startsWith('/') && !technical.has(value)) displayStrings.add(value)
    else if(Array.isArray(value)) value.forEach(collect)
    else if(value && typeof value==='object') Object.values(value).forEach(collect)
  }
  collect(english)
  for (const collection of ['products','projects','articles']) for (const doc of cms[collection]) {
    for(const key of ['title','summary','body','location','crop','topic']) if(doc[key]) doc[key].split(/\n\s*\n/).forEach((s:string)=>displayStrings.add(s))
  }
  for(const locale of ['es','fr','ar','ru'] as const) for(const text of displayStrings) assert.ok(Object.hasOwn(dictionaries[locale]!,text), `Missing ${locale}: ${text}`)
})

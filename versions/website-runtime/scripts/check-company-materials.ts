import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { originalLocalizedCopy } from './company-original'
import { products as sourceProducts, projects as sourceProjects, languages } from '../research/company-update-20261217/catalogue'
import { greenhouseGroups, greenhouseGroup } from '../src/lib/catalogue'
const base=process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
const payload=await getPayload({config})
try {
 const imageURLs=new Set<string>()
 for(const locale of languages) {
  for(const [collection,source] of [['products',sourceProducts],['projects',sourceProjects]] as const) {
   const docs=await payload.find({collection,locale,fallbackLocale:false,depth:1,limit:100,where:{status:{equals:'published'}}})
   assert.equal(docs.totalDocs,source.length,`${locale}/${collection} count`)
   for(const material of source){
    const doc=docs.docs.find(doc=>doc.slug===material.slug)
    assert.ok(doc,`Missing ${locale}/${material.slug}`)
    assert.equal(doc.translated,true)
    assert.equal(doc.demo,false)
    assert.ok(doc.title && doc.summary && doc.body && doc.seo?.description)
    const expected=originalLocalizedCopy(doc.slug,locale)
    assert.equal(doc.title,expected.title,`Full title mismatch: ${locale}/${doc.slug}`)
    assert.equal(doc.body,expected.body,`Full body mismatch: ${locale}/${doc.slug}`)
    assert.equal(doc.summary,expected.summary)
    if(locale!=='zh') assert.doesNotMatch(doc.title+doc.summary+doc.body,/[\u3400-\u9fff]/,`Untranslated ${locale}/${doc.slug}`)
    if(collection==='products' && 'category' in doc && doc.category==='structure') {
      assert.ok(greenhouseGroup(doc.slug,doc.series),`Missing product series: ${doc.slug}`)
      assert.ok(doc.gallery?.length)
      for(const row of doc.gallery!) {
        assert.equal(typeof row.photo,'object')
        if(typeof row.photo==='object') {
          assert.ok(row.photo.url)
          assert.ok(row.photo.alt)
          imageURLs.add(row.photo.url!)
        }
      }
    }
    if(collection==='projects') { assert.ok(!doc.image && !doc.imagePath,'Cases must not reuse product photos'); assert.ok('location' in doc && doc.location) }
   }
  }
 }
 assert.equal(imageURLs.size,45)
 for(const url of imageURLs) {
   const response=await fetch(new URL(url,base))
   assert.equal(response.status,200,url)
   assert.match(response.headers.get('content-type')||'',/^image\//)
 }
 const sourceFiles=['棚型介绍','温室配套系统介绍','案例']
 const headings=await Promise.all(sourceFiles.map(async name=>JSON.parse(await readFile(`research/company-update-20261217/${name}.json`,'utf8')) as {text:string}[]))
 for(const material of sourceProducts) assert.ok(headings[material.category==='system'?1:0].some(row=>row.text===material.title[0]),`Unmatched source heading: ${material.title[0]}`)
 for(const material of sourceProjects) assert.ok(headings[2].some(row=>row.text===material.title[0]),`Unmatched project source: ${material.title[0]}`)
 for(const group of greenhouseGroups) {
   const html=await (await fetch(`${base}/zh/products?group=${group.id}`)).text()
   assert.equal((html.match(/class="content-card /g)||[]).length,group.slugs.length,`Group filter ${group.id}`)
 }
 for(const locale of languages) {
  for(const [section,slug] of [['products','backfilled-solar'],['products','iot-control'],['projects','xinjiang-gobi-agriculture'],['projects','turkmenistan-materials-export']]) {
   const response=await fetch(`${base}/${locale}/${section}/${slug}`)
   assert.equal(response.status,200)
   const html=await response.text()
   assert.ok(html.includes(`href="${base}/${locale}/${section}/${slug}"`),'Canonical detail URL')
   assert.equal((html.match(/rel="alternate" hrefLang=/g)||[]).length,6,'Six translated detail alternates')
  }
 }
 console.log('PASS: 21 products, 10 cases, six locales, 45 media files, complete original copy and translations, source headings, series filters and detail SEO links.')
} finally {await payload.destroy()}

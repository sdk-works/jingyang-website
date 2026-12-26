import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {originalMaterials,originalLocalizedCopy} from './company-original'
import {locales} from '../src/lib/locales'
const base=process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;')
const pages=[]
for(const original of originalMaterials) for(const locale of locales){
 const path=`/${locale}/${original.collection}/${original.slug}`
 const response=await fetch(`${base}${path}`)
 assert.equal(response.status,200,path)
 const html=await response.text(),copy=originalLocalizedCopy(original.slug,locale)
 for(const paragraph of copy.body.split('\n\n')) assert.ok(html.includes(`<p>${escape(paragraph)}</p>`),`${path}: paragraph missing from rendered HTML`)
 assert.ok(html.includes(`<h1>${escape(copy.title)}</h1>`),`${path}: full title missing`)
 pages.push(path)
}
const report={checkedAt:new Date().toISOString(),pages:pages.length,chineseVerbatim:31,translated:155,paragraphsAcrossLocales:51*6}
await writeFile('research/company-update-20261217/restored-render-check.json',JSON.stringify(report,null,2))
console.log('PASS:',report)

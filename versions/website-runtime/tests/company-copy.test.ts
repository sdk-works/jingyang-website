import test from 'node:test'
import assert from 'node:assert/strict'
import { originalMaterials, originalLocalizedCopy } from '../scripts/company-original'
import { locales } from '../src/lib/locales'

test('all company detail languages retain original paragraph structure and numeric parameters',()=>{
 assert.equal(originalMaterials.length,31)
 assert.equal(originalMaterials.reduce((sum,item)=>sum+item.paragraphs.length,0),51)
 const numbers=(text:string)=>[...text.matchAll(/\d+(?:[.,]\d+)?/g)].map(match=>match[0].replace(',','.'))
 for(const original of originalMaterials) for(const locale of locales){
  const copy=originalLocalizedCopy(original.slug,locale)
  assert.ok(copy.title.trim() && copy.summary.trim())
  assert.equal(copy.body.split('\n\n').length,original.paragraphs.length,`${locale}/${original.slug} paragraphs`)
  if(locale==='zh') assert.equal(copy.body,original.paragraphs.join('\n\n'))
  else assert.doesNotMatch(copy.body,/[\u3400-\u9fff]/)
  for(const number of numbers(original.paragraphs.join('\n'))) assert.ok(numbers(copy.body).includes(number),`${locale}/${original.slug}: missing ${number}`)
 }
})

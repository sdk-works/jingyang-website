import {test} from 'node:test'
import assert from 'node:assert/strict'
import {richTextEntries,richTextPlain,translatedRichText,normalizeEditorial} from '../src/lib/editorial'
import {formFeedback} from '../src/lib/form-feedback'
import {rateLimit,clientAddress} from '../src/lib/request-security'
import {notFoundResponse} from '../src/lib/not-found-response'
const rich={root:{type:'root',children:[{type:'heading',tag:'h2',children:[{type:'text',text:'跨度8 m'}]},{type:'paragraph',children:[{type:'text',text:'现场情况'}]}]}}
test('rich translation preserves formatting and never mutates source',()=>{
 const original=JSON.stringify(rich),map=richTextEntries(rich),keys=Object.keys(map)
 const result=translatedRichText(rich,{[keys[0]]:'Span 8 m',[keys[1]]:'Site conditions'})
 assert.equal(result.root.children[0].tag,'h2');assert.equal(result.root.children[0].children[0].text,'Span 8 m');assert.equal(JSON.stringify(rich),original)
 assert.throws(()=>translatedRichText(rich,{}),/结构/)
})
test('plain fallback is kept, drafts are not marked as published',()=>{
 const d=normalizeEditorial({data:{bodyRich:rich,_status:'draft',status:'published'},req:{context:{}}})
 assert.equal(d.status,'draft');assert.equal(d.body,'跨度8 m\n\n现场情况');assert.equal(richTextPlain(null),'')
})
test('legacy plain-text updates cannot leave stale rich text; clearing rich text cannot publish old fallback',()=>{
 const d=normalizeEditorial({data:{body:'新的正文',_status:'draft'},req:{context:{}}})
 assert.equal(richTextPlain(d.bodyRich),'新的正文')
 assert.throws(()=>normalizeEditorial({data:{bodyRich:{root:{type:'root',children:[]}},_status:'published'},originalDoc:{title:'标题',summary:'摘要',body:'旧正文',translated:true},req:{context:{}}}),/补齐/)
})
test('public form distinguishes invalid, duplicate, rate and network failures in six languages',()=>{
 for(const locale of ['zh','en','es','fr','ar','ru'] as const){const values=[formFeedback(locale,400),formFeedback(locale,429,'DUPLICATE'),formFeedback(locale,429),formFeedback(locale,0),formFeedback(locale,500)];assert.equal(new Set(values).size,5)}
})
test('rate limiter rejects burst, expires and does not trust forwarded-for',()=>{
 assert.equal(rateLimit('test-window',2,1000,10000),0);assert.equal(rateLimit('test-window',2,1000,10000),0);assert.equal(rateLimit('test-window',2,1000,10000),1);assert.equal(rateLimit('test-window',2,1000,11001),0)
 assert.equal(clientAddress(new Headers({'x-forwarded-for':'fake'})),'unknown')
})
test('404 returns title and navigation without requiring client JavaScript',async()=>{
 const r=notFoundResponse(),html=await r.text()
 assert.equal(r.status,404);assert.match(html,/<title>页面未找到/);assert.match(html,/<h1>/);assert.match(html,/href="\/zh"/);assert.doesNotMatch(html,/<script/)
})

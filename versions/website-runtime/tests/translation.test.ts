import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateTranslation, sourceHash, translationSource, generateTranslation} from '../src/lib/translation'
test('translation rejects missing fields, changed numbers, changed URLs and residual Chinese',()=>{
 const source={title:'跨度8米',body:'资料 https://example.com/a'}
 assert.deepEqual(validateTranslation(source,{title:'Span 8 m',body:'Reference https://example.com/a'}),[])
 assert.ok(validateTranslation(source,{title:'Span 9 m',body:'Reference'}).length>=2)
 assert.ok(validateTranslation(source,{title:'跨度8米'}).length>=2)
 assert.ok(validateTranslation({body:'跨度8米'},{body:'Span 8 cm'}).some(e=>e.includes('单位')))
 assert.ok(validateTranslation({body:'材料 Q235B'},{body:'Material Q235C'}).some(e=>e.includes('型号')))
})
test('source fingerprint excludes credentials and publication metadata',()=>{
 assert.equal(sourceHash(translationSource({title:'温室',body:'正文',password:'x'})),sourceHash(translationSource({title:'温室',body:'正文',password:'y',status:'published'})))
})
test('translation must preserve shared parameter row IDs and array shape',()=>{
 const source={specs:[{id:'stable-row',label:'跨度',value:'8 m'}]}
 assert.ok(validateTranslation(source,{specs:[{label:'Span',value:'8 m'}]}).some(e=>e.includes('标识')))
 assert.ok(validateTranslation(source,{specs:[]}).length)
 assert.deepEqual(validateTranslation(source,{specs:[{id:'stable-row',label:'Span',value:'8 m'}]}),[])
})
test('unconfigured generator fails without a network request',async()=>{
 const base=process.env.TRANSLATION_API_URL,model=process.env.TRANSLATION_MODEL
 delete process.env.TRANSLATION_API_URL;delete process.env.TRANSLATION_MODEL
 try{await assert.rejects(generateTranslation({title:'温室'},'en'),/未配置/)}finally{
  if(base!==undefined)process.env.TRANSLATION_API_URL=base
  if(model!==undefined)process.env.TRANSLATION_MODEL=model
 }
})

import {realpathSync,readFileSync,writeFileSync} from 'node:fs'
import {getPayload} from 'payload'
import config from '../src/payload.config'
import {translationSource,sourceHash} from '../src/lib/translation'
if(!realpathSync('.').startsWith('/home/ubuntu/jy-website-ops-candidate-'))throw Error('Candidate only')
const p:any=await getPayload({config})
try{
 const fixture=JSON.parse(readFileSync('ops-http-fixture.json','utf8'))
 const doc=await p.findByID({collection:'articles',id:fixture.articleId,locale:'zh',draft:true})
 const source=translationSource(doc)
 const result=JSON.parse(JSON.stringify(source),(key,value)=>key==='richLayout'?value:typeof value==='string'?value.replaceAll('审核中文','Review Chinese').replaceAll('测试内容','Test content'):value)
 const job=await p.create({collection:'translation-jobs',data:{key:'ops-http-'+Date.now(),collection:'articles',documentId:String(doc.id),language:'en',sourceHash:sourceHash(source),source,result,status:'review'}})
 writeFileSync('ops-http-fixture.json',JSON.stringify({...fixture,jobId:job.id,result}))
 console.log('PASS isolated HTTP fixture ready')
}finally{await p.destroy()}

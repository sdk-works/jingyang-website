import assert from 'node:assert/strict'
import {getPayload, createLocalReq} from 'payload'
import config from '../src/payload.config'
import {translationJobs} from '../src/lib/translation'
const payload:any=await getPayload({config})
try {
 const user=await payload.create({collection:'users',data:{email:`review-${Date.now()}@example.invalid`,password:'REDACTED_ARCHIVE_SECRET'}})
 const req:any=await createLocalReq({user,locale:'zh'},payload)
 const article=await payload.create({collection:'articles',locale:'zh',req,data:{title:'温室8米',slug:`review-${Date.now()}`,summary:'跨度8米',body:'参数8米',status:'draft'}})
 let jobs=await payload.find({collection:'translation-jobs',where:{documentId:{equals:String(article.id)}},limit:20})
 assert.equal(jobs.totalDocs,5)
 await payload.update({collection:'articles',id:article.id,locale:'zh',req,data:{status:'draft'}})
 assert.equal((await payload.find({collection:'translation-jobs',where:{documentId:{equals:String(article.id)}},limit:20})).totalDocs,5)
 const job=jobs.docs.find((j:any)=>j.language==='en')
 const result={title:'Greenhouse 8 m',summary:'Span 8 m',body:'Parameter 8 m'}
 await payload.update({collection:'translation-jobs',id:job.id,data:{status:'review',result}})
 const endpoint=(translationJobs.endpoints as any[])[0]
 assert.equal((await endpoint.handler({user:null})).status,401)
 req.headers=new Headers({origin:'http://127.0.0.1:3311'});req.routeParams={id:job.id};req.json=async()=>({confirm:true,result})
 assert.equal((await endpoint.handler(req)).status,200)
 const en=await payload.findByID({collection:'articles',id:article.id,locale:'en',fallbackLocale:false})
 assert.equal(en.title,'Greenhouse 8 m');assert.equal(en.translated,true)
 await payload.update({collection:'articles',id:article.id,locale:'zh',req,data:{body:'参数9米'}})
 await payload.update({collection:'translation-jobs',id:job.id,data:{status:'review'}})
 assert.equal((await endpoint.handler(req)).status,409)
 const audits=await payload.find({collection:'audit-events',where:{resource:{equals:'articles'}},limit:100})
 assert.ok(audits.totalDocs>=3)
 assert.ok(audits.docs.every((d:any)=>!JSON.stringify(d).includes('Isolated-Review-Only')))
 await assert.rejects(payload.update({collection:'audit-events',id:audits.docs[0].id,req,overrideAccess:false,data:{action:'tamper'}}))
 await assert.rejects(payload.delete({collection:'audit-events',id:audits.docs[0].id,req,overrideAccess:false}))
 console.log('PASS isolated CMS: five language jobs, deduplication, unauthenticated rejection, human approval, stale source rejection, operation audit')
} finally {await payload.destroy()}

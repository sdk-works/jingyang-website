import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {getPayload} from 'payload'
import config from '../src/payload.config'
const payload:any=await getPayload({config})
try{
 const doc=await payload.create({collection:'articles',locale:'zh',data:{title:'温室方案设计',slug:`local-model-review-${Date.now()}`,status:'draft',summary:'了解场地、气候与作物需求，沟通棚型、结构布局及配套系统。',body:'根据确认的方案协调温室骨架、覆盖材料、配件及环境控制设备。具体服务范围在项目合同中确认。'}})
 const jobs=await payload.find({collection:'translation-jobs',where:{and:[{collection:{equals:'articles'}},{documentId:{equals:String(doc.id)}}]},limit:10})
 assert.equal(jobs.totalDocs,5)
 const results=[]
 for(const job of jobs.docs){
  const run=spawnSync(process.execPath,['--import','tsx','scripts/translation-worker.ts'],{env:{...process.env,TRANSLATION_JOB_ID:String(job.id)},encoding:'utf8',timeout:300000})
  assert.equal(run.status,0,run.stderr)
  const done=await payload.findByID({collection:'translation-jobs',id:job.id})
  assert.ok(['review','blocked'].includes(done.status),JSON.stringify({status:done.status,checks:done.checks}))
  assert.ok(done.result?.title)
  results.push({language:done.language,status:done.status,checks:done.checks,result:done.result})
 }
 const recovery=jobs.docs[0]
 await payload.update({collection:'translation-jobs',id:recovery.id,data:{status:'queued',attempts:0}})
 const offline=spawnSync(process.execPath,['--import','tsx','scripts/translation-worker.ts'],{env:{...process.env,TRANSLATION_JOB_ID:String(recovery.id),TRANSLATION_API_URL:'http://127.0.0.1:9/v1'},encoding:'utf8',timeout:30000})
 assert.equal(offline.status,0,offline.stderr)
 const failed=await payload.findByID({collection:'translation-jobs',id:recovery.id})
 assert.equal(failed.status,'queued');assert.equal(failed.attempts,0)
 await payload.update({collection:'translation-jobs',id:recovery.id,data:{status:'processing',attempts:1,startedAt:new Date(Date.now()-20*60*1000).toISOString()}})
 const resumed=spawnSync(process.execPath,['--import','tsx','scripts/translation-worker.ts'],{env:{...process.env,TRANSLATION_JOB_ID:String(recovery.id)},encoding:'utf8',timeout:300000})
 assert.equal(resumed.status,0,resumed.stderr)
 const recovered=await payload.findByID({collection:'translation-jobs',id:recovery.id})
 assert.ok(['review','blocked'].includes(recovered.status));assert.equal(recovered.attempts,2)
 const en=await payload.findByID({collection:'articles',id:doc.id,locale:'en',fallbackLocale:false})
 assert.notEqual(en.translated,true)
 writeFileSync('local-model-selfcheck.json',JSON.stringify({model:process.env.TRANSLATION_MODEL,results,auto_publish:false,offline_waiting:'PASS',interrupted_recovery:'PASS',human_linguistic_review:'NOT_RUN'},null,2))
 console.log('PASS real local model: Chinese save → five queued jobs → generation + model review → human review/correction; offline waiting + interrupted recovery; no automatic publication')
}finally{await payload.destroy()}

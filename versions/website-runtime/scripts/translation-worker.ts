// One task per invocation. systemd timer runs this serially; lock also guards manual runs.
import {openSync,readFileSync,unlinkSync,closeSync,statSync} from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { generateTranslation, validateTranslation, reviewTranslation, sourceHash, translationSource } from '../src/lib/translation'
const lock=path.resolve('.translation-worker.lock')
try{const fd=openSync(lock,'wx',0o600);closeSync(fd)}catch(error:any){
 if(error.code!=='EEXIST')throw error
 const pid=Number(readFileSync(lock,'utf8'))
 if(!pid && Date.now()-statSync(lock).mtimeMs<10*60*1000){console.log('Worker starting');process.exit(0)}
 if(pid>0){try{process.kill(pid,0);console.log('Worker already running');process.exit(0)}catch(e:any){if(e.code!=='ESRCH')throw e}}
 unlinkSync(lock);const fd=openSync(lock,'wx',0o600);closeSync(fd)
}
const {writeFileSync}=await import('node:fs');writeFileSync(lock,String(process.pid))
let payload:any
try {
 if(!process.env.TRANSLATION_API_URL||!process.env.TRANSLATION_MODEL)throw new Error('未配置翻译服务，未调用模型')
 payload=await getPayload({config})
 let ready=false
 try{
  const response=await fetch(process.env.TRANSLATION_API_URL.replace(/\/$/,'')+'/models',{signal:AbortSignal.timeout(8000)})
  const models=response.ok?await response.json():null
  ready=Array.isArray(models?.data)&&models.data.some((m:any)=>m.id===process.env.TRANSLATION_MODEL)
 }catch{}
 if(!ready)console.log('WAITING_LOCAL_MODEL: pending jobs retained; retry budget unchanged')
 if(ready){
 const cutoff=new Date(Date.now()-10*60*1000).toISOString()
 const jobs=await payload.find({collection:'translation-jobs',where:{and:[
  ...(process.env.TRANSLATION_JOB_ID?[{id:{equals:process.env.TRANSLATION_JOB_ID}}]:[]),
  {or:[
   {and:[{status:{in:['queued','waiting_config','failed']}},{or:[{attempts:{less_than:3}},{attempts:{exists:false}}]}]},
   {and:[{status:{equals:'processing'}},{startedAt:{less_than:cutoff}}]},
  ]},
 ]},limit:1,sort:'createdAt'})
 for(const job of jobs.docs){
  if(job.status==='processing' && (job.attempts||0)>=3){await payload.update({collection:'translation-jobs',id:job.id,data:{status:'failed',checks:['工作进程中断且已达到3次，请人工重试。']}});continue}
  const attempts=(job.attempts||0)+1
  await payload.update({collection:'translation-jobs',id:job.id,data:{status:'processing',startedAt:new Date().toISOString(),attempts}})
  try{
   const current=await payload.findByID({collection:job.collection,id:job.documentId,locale:'zh',fallbackLocale:false,draft:true})
   if(sourceHash(translationSource(current))!==job.sourceHash){await payload.update({collection:'translation-jobs',id:job.id,data:{status:'stale'}});continue}
   const result=await generateTranslation(job.source,job.language),checks=validateTranslation(job.source,result)
   const languageReview=checks.length?[]:await reviewTranslation(job.source,result,job.language)
   checks.push(...languageReview.map(issue=>'模型复核：'+issue))
   const latest=await payload.findByID({collection:job.collection,id:job.documentId,locale:'zh',fallbackLocale:false,draft:true})
   const status=sourceHash(translationSource(latest))!==job.sourceHash?'stale':checks.length?'blocked':'review'
   await payload.update({collection:'translation-jobs',id:job.id,data:{result,checks,languageReview,status}})
   console.log(JSON.stringify({job:job.id,language:job.language,status:checks.length?'blocked':'review'}))
  }catch{
   await payload.update({collection:'translation-jobs',id:job.id,data:{status:'failed',checks:[`生成失败（第${attempts}次）；达到3次后请人工重试。`]}})
   console.log(JSON.stringify({job:job.id,status:'failed',attempts}))
  }
 }
 }
}finally{if(payload)await payload.destroy();unlinkSync(lock)}

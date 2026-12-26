import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { originalGreenhouses } from './greenhouse-original'

const stamp=new Date().toISOString().replace(/[:.]/g,'-')
const backup=`backups/before-original-greenhouse-copy-${stamp}.db`
await mkdir('backups',{recursive:true})
const result=spawnSync(process.env.PYTHON_BIN || 'python3',['-c','import sqlite3,sys;s=sqlite3.connect("greenhouse.db");d=sqlite3.connect(sys.argv[1]);s.backup(d);d.close();s.close()',backup],{encoding:'utf8'})
if(result.status!==0) throw new Error(`Backup failed: ${result.stderr}`)
const payload=await getPayload({config})
try {
 const existing=await payload.find({collection:'products',locale:'zh',limit:100})
 assert.equal(originalGreenhouses.length,13)
 const targets=originalGreenhouses.map(original=>{
  const doc=existing.docs.find(doc=>doc.slug===original.slug)
  assert.ok(doc,`Missing existing product ${original.slug}`)
  return {original,id:doc.id}
 })
 for(const {original,id} of targets) {
  await payload.update({collection:'products',id,locale:'zh',data:{title:original.title,summary:original.summary,body:original.body,seo:{title:original.title,description:original.summary}}})
  const saved=await payload.findByID({collection:'products',id,locale:'zh',fallbackLocale:false})
  assert.equal(saved.title,original.title)
  assert.equal(saved.body,original.body)
  assert.equal(saved.summary,original.summary)
 }
 const report={date:stamp,backup,language:'zh',products:targets.length,paragraphs:originalGreenhouses.reduce((sum,p)=>sum+p.paragraphs.length,0),mode:'verbatim original body; first original sentence for summaries'}
 await writeFile('research/company-update-20261217/original-copy-report.json',JSON.stringify(report,null,2))
 console.log(report)
} finally {await payload.destroy()}

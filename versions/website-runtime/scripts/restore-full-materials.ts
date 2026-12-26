import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { originalMaterials, originalLocalizedCopy } from './company-original'
import { locales } from '../src/lib/locales'

const selected=process.argv.includes('--zh-only') ? ['zh'] as const : locales
// Validate all required copy before starting writes.
for(const original of originalMaterials) for(const locale of selected) originalLocalizedCopy(original.slug,locale)
const stamp=new Date().toISOString().replace(/[:.]/g,'-')
const backup=`backups/before-full-original-copy-${stamp}.db`
await mkdir('backups',{recursive:true})
const result=spawnSync(process.env.PYTHON_BIN || 'python3',['-c','import sqlite3,sys;s=sqlite3.connect("greenhouse.db");d=sqlite3.connect(sys.argv[1]);s.backup(d);d.close();s.close()',backup],{encoding:'utf8'})
if(result.status!==0) throw new Error(result.stderr)
const payload=await getPayload({config})
try {
 const targets=[]
 for(const original of originalMaterials){
  const found=await payload.find({collection:original.collection,where:{slug:{equals:original.slug}},limit:1})
  assert.equal(found.docs.length,1,original.slug)
  targets.push({original,id:found.docs[0].id})
 }
 for(const {original,id} of targets) for(const locale of selected){
  const copy=originalLocalizedCopy(original.slug,locale)
  await payload.update({collection:original.collection,id,locale,data:copy})
  const saved=await payload.findByID({collection:original.collection,id,locale,fallbackLocale:false})
  assert.equal(saved.body,copy.body)
  assert.equal(saved.title,copy.title)
 }
 const report={date:stamp,backup,languages:selected,entries:targets.length,sourceParagraphs:originalMaterials.reduce((sum,item)=>sum+item.paragraphs.length,0),mode:'Chinese verbatim; other languages translated paragraph by paragraph from the complete source'}
 await writeFile(`research/company-update-20261217/full-restoration-${selected.length===1?'zh':'all'}-report.json`,JSON.stringify(report,null,2))
 console.log(report)
}finally{await payload.destroy()}

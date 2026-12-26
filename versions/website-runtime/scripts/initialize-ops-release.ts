// Explicit offline migration on an inactive release, never on the active website.
import {realpathSync,readFileSync,writeFileSync} from 'node:fs'
import {getPayload} from 'payload'
import config from '../src/payload.config'
import {plainToRichText} from '../src/lib/editorial'
const cwd=realpathSync('.')
const marker=JSON.parse(readFileSync('.ops-stage.json','utf8'))
if(!cwd.startsWith('/opt/jy-website-release-')||cwd===realpathSync('/opt/jingyang-greenhouse')||marker.stage!==cwd||process.env.OPS_STAGE_MIGRATION!=='20261225')throw Error('Inactive staged release only')
const p:any=await getPayload({config}),report:any[]=[]
try{
 for(const collection of ['products','projects','articles']){
  const docs=await p.find({collection,limit:1000,overrideAccess:true,locale:'zh',fallbackLocale:false})
  if(docs.docs.length!==docs.totalDocs)throw Error('Content pagination must be handled before migration')
  for(const doc of docs.docs)for(const locale of ['zh','en','es','fr','ar','ru']){
   const current=await p.findByID({collection,id:doc.id,locale,fallbackLocale:false,overrideAccess:true})
   await p.update({collection,id:doc.id,locale,overrideAccess:true,context:{editorialMigration:true},data:{bodyRich:plainToRichText(current.body||''),_status:current.status==='published'?'published':'draft'}})
  }
  report.push({collection,documents:docs.totalDocs,languages:6})
 }
 writeFileSync('ops-content-migration.json',JSON.stringify(report,null,2))
 console.log(JSON.stringify({status:'PASS_CONTENT_MIGRATION',report}))
}finally{await p.destroy()}

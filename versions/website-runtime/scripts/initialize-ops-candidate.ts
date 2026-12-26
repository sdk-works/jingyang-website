// Candidate only: schema push must never run against the production path.
import {realpathSync,writeFileSync} from 'node:fs'
import {getPayload} from 'payload'
import config from '../src/payload.config'
const cwd=realpathSync('.')
if(!cwd.startsWith('/home/ubuntu/jy-website-ops-candidate-')||process.env.OPS_INITIALIZE_CONTENT!=='true')throw Error('只允许显式初始化隔离候选库')
const payload=await getPayload({config})
const report:any[]=[]
try{
 for(const collection of ['products','projects','articles'] as const){
  const docs=await payload.find({collection,limit:1000,overrideAccess:true,locale:'zh',fallbackLocale:false})
  for(const doc of docs.docs){
   for(const locale of ['zh','en','es','fr','ar','ru'] as const){
    const current=await payload.findByID({collection,id:doc.id,locale,fallbackLocale:false,overrideAccess:true})
    const text=current.body||''
    const bodyRich={root:{type:'root',version:1,format:'',indent:0,direction:null,children:text.split(/\n\s*\n/).filter(Boolean).map(text=>({type:'paragraph',version:1,format:'',indent:0,direction:null,textFormat:0,textStyle:'',children:[{type:'text',version:1,text,format:0,detail:0,mode:'normal',style:''}]}))}}
    await payload.update({collection,id:doc.id,locale,overrideAccess:true,context:{editorialMigration:true},data:{bodyRich:bodyRich as any,_status:current.status==='published'?'published':'draft'}})
   }
  }
  report.push({collection,documents:docs.totalDocs,languages:6})
 }
 writeFileSync('ops-content-migration.json',JSON.stringify(report,null,2))
 console.log(JSON.stringify(report))
}finally{await payload.destroy()}

import assert from 'node:assert/strict'
import {realpathSync,writeFileSync} from 'node:fs'
import {getPayload} from 'payload'
import config from '../src/payload.config'
import {allPermissions} from '../src/lib/permissions'
import {richTextEntries} from '../src/lib/editorial'
if(!realpathSync('.').startsWith('/home/ubuntu/jy-website-ops-candidate-'))throw Error('Only candidate DB')
const payload:any=await getPayload({config}),report:any[]=[]
const pass=(name:string)=>{report.push({name,status:'PASS'});console.log('PASS '+name)}
const suffix=Date.now(),slug='ops-check-'+suffix
const rich=(text:string)=>({root:{type:'root',version:1,format:'',indent:0,direction:null,children:[{type:'paragraph',version:1,format:'',indent:0,direction:null,children:[{type:'text',version:1,text,format:0,detail:0,mode:'normal',style:''}]}]}})
try{
 const staff=await payload.create({collection:'users',data:{email:`ops-${suffix}@example.test`,password:'REDACTED_ARCHIVE_SECRET',name:'候选验收',permissions:[...allPermissions]}})
 const readPublic=()=>payload.find({collection:'articles',locale:'zh',overrideAccess:false,where:{slug:{equals:slug}}})
 const doc=await payload.create({collection:'articles',locale:'zh',draft:true,data:{slug,title:'审核中文',summary:'测试内容',bodyRich:rich('测试内容'),translated:true,_status:'draft'}})
 assert.equal((await readPublic()).totalDocs,0);pass('New draft is private')
 await payload.update({collection:'articles',id:doc.id,locale:'zh',data:{_status:'published'}})
 assert.equal((await readPublic()).docs[0].title,'审核中文');pass('Explicit publish is public')
 await payload.update({collection:'articles',id:doc.id,locale:'zh',draft:true,data:{title:'修改草稿',_status:'draft'}})
 assert.equal((await readPublic()).docs[0].title,'审核中文');pass('Save draft preserves previous public title')
 const draft=await payload.findByID({collection:'articles',id:doc.id,locale:'zh',draft:true,overrideAccess:false,user:staff})
 assert.equal(draft.title,'修改草稿');assert.ok(Object.keys(richTextEntries(draft.bodyRich)).length);pass('Authenticated draft returns latest rich content')
 const versions=await payload.findVersions({collection:'articles',where:{parent:{equals:doc.id}},limit:30,sort:'createdAt',overrideAccess:false,user:staff})
 assert.ok(versions.totalDocs>=3)
 const original=versions.docs.find((v:any)=>v.version.title==='审核中文'&&v.version._status==='published')
 assert.ok(original);await payload.restoreVersion({collection:'articles',id:original.id,overrideAccess:false,user:staff})
 assert.equal((await readPublic()).docs[0].title,'审核中文');pass('Historical published version can be restored')
 await assert.rejects(payload.findVersions({collection:'articles',overrideAccess:false}),/./);pass('Anonymous version history denied')
 const inquiry=await payload.create({collection:'inquiries',data:{name:'候选询盘测试',phone:'123456789',message:'隔离测试，不联系客户',owner:'候选验收',nextContactAt:new Date(Date.now()-60000).toISOString(),stage:'new',followUps:[{at:new Date().toISOString(),staff:'候选验收',channel:'其他',note:'只验证候选数据库'}]}})
 const note=await payload.find({collection:'customer-notifications',where:{inquiryId:{equals:String(inquiry.id)}}})
 assert.equal(note.totalDocs,1);assert.equal(note.docs[0].status,'pending');pass('New inquiry creates durable pending notification')
 await assert.rejects(payload.find({collection:'inquiries',overrideAccess:false}),/./);pass('Anonymous inquiries denied')
 await assert.rejects(payload.find({collection:'customer-notifications',overrideAccess:false}),/./);pass('Anonymous notifications denied')
 const partial=await payload.create({collection:'articles',locale:'zh',draft:true,data:{slug:'partial-'+suffix,title:'未完成草稿',_status:'draft'}})
 assert.ok(partial.id)
 await assert.rejects(payload.update({collection:'articles',id:partial.id,locale:'zh',data:{_status:'published',translated:true}}),/补齐|无效/)
 pass('Incomplete draft saves, but cannot be published')
 writeFileSync('ops-http-fixture.json',JSON.stringify({email:staff.email,password:'REDACTED_ARCHIVE_SECRET',articleId:doc.id,slug,inquiryId:inquiry.id}))
}finally{writeFileSync('ops-integration-result.json',JSON.stringify(report,null,2));await payload.destroy()}

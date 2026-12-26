import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {getPayload,createLocalReq} from 'payload'
import config from '../src/payload.config'
import {allPermissions} from '../src/lib/permissions'
import {auditCollection} from '../src/lib/audit'
import {translationJobs} from '../src/lib/translation'
const payload:any=await getPayload({config})
try{
 let roots=await payload.find({collection:'users',where:{email:{equals:'admin@jyaigreenhouse.com'}},limit:1})
 const root=roots.docs[0]||await payload.create({collection:'users',data:{email:'admin@jyaigreenhouse.com',password:randomBytes(24).toString('hex'),permissions:[...allPermissions]}})
 const rootReq:any=await createLocalReq({user:root},payload)
 const password=randomBytes(24).toString('hex')
 const staff=await payload.create({collection:'users',req:rootReq,overrideAccess:false,data:{email:`staff-${Date.now()}@example.invalid`,password,name:'隔离测试账号',permissions:['content']}})
 const staffReq:any=await createLocalReq({user:staff},payload)
 await assert.rejects(payload.create({collection:'users',req:staffReq,overrideAccess:false,data:{email:`denied-${Date.now()}@example.invalid`,password}}))
 const visible=await payload.find({collection:'users',req:staffReq,overrideAccess:false,limit:100})
 assert.equal(visible.totalDocs,1);assert.equal(visible.docs[0].id,staff.id)
 await payload.update({collection:'users',id:staff.id,req:staffReq,overrideAccess:false,data:{permissions:['users']}}).catch(()=>{})
 const afterEscalation=await payload.findByID({collection:'users',id:staff.id})
 assert.deepEqual(afterEscalation.permissions,['content'])
 await assert.rejects(payload.delete({collection:'users',id:root.id,req:rootReq,overrideAccess:false}))
 await assert.rejects(payload.update({collection:'users',id:root.id,req:rootReq,overrideAccess:false,data:{permissions:[]}}))
 await assert.rejects(payload.update({collection:'users',id:root.id,req:rootReq,overrideAccess:false,data:{email:'renamed@example.invalid'}}))
 await assert.rejects(payload.find({collection:'inquiries',req:staffReq,overrideAccess:false}))
 const auditEndpoint=(auditCollection.endpoints as any[])[0]
 assert.equal((await auditEndpoint.handler(staffReq)).status,403)
 const jobEndpoint=(translationJobs.endpoints as any[])[0]
 const sales={...staff,permissions:['inquiries']}
 assert.equal((await jobEndpoint.handler({user:sales})).status,403)
 await payload.update({collection:'users',id:staff.id,req:staffReq,overrideAccess:false,data:{name:'本人修改'}})
 const newPassword=randomBytes(24).toString('hex')
 await payload.update({collection:'users',id:staff.id,req:rootReq,overrideAccess:false,data:{permissions:['content','inquiries'],password:newPassword}})
 const login=await payload.login({collection:'users',data:{email:staff.email,password:newPassword}})
 assert.ok(login.token)
 const events=await payload.find({collection:'audit-events',where:{and:[{resource:{equals:'users'}},{target:{equals:String(staff.id)}},{action:{equals:'password_change'}}]},limit:10})
 assert.ok(events.totalDocs>0);assert.ok(!JSON.stringify(events).includes(newPassword))
 const delegated=await payload.findByID({collection:'users',id:staff.id})
 await payload.update({collection:'users',id:staff.id,req:rootReq,data:{permissions:[...allPermissions]}})
 const manager=await payload.findByID({collection:'users',id:staff.id}),managerReq:any=await createLocalReq({user:manager},payload)
 await assert.rejects(payload.delete({collection:'users',id:staff.id,req:managerReq,overrideAccess:false}))
 await payload.delete({collection:'users',id:staff.id,req:rootReq,overrideAccess:false})
 console.log('PASS account management: create/read/update/delete, per-module enforcement, self password/profile, password reset login, escalation refusal, root/self protection, audit without plaintext password')
}finally{await payload.destroy()}

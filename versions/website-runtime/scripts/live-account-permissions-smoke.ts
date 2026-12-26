import {getPayload} from 'payload'
import config from '../src/payload.config'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {allPermissions} from '../src/lib/permissions'
const payload:any=await getPayload({config})
const count=(await payload.find({collection:'users',limit:1})).totalDocs
const created:any[]=[]
const base=process.env.ACCOUNT_SMOKE_BASE||'http://127.0.0.1:3300',origin=process.env.NEXT_PUBLIC_SERVER_URL||'https://www.jyaigreenhouse.com'
async function request(route:string,token?:string,method='GET',data?:any){
 const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json',Origin:origin,Host:new URL(origin).host,'X-Forwarded-Proto':new URL(origin).protocol.slice(0,-1),...(token?{Authorization:`JWT ${token}`,Cookie:`payload-token=${token}`}:{})},...(data?{body:JSON.stringify(data)}:{})})
 const text=await r.text();let json:any;try{json=JSON.parse(text)}catch{}
 return {status:r.status,json,text}
}
try{
 const suffix=randomBytes(8).toString('hex'),password=randomBytes(24).toString('hex')
 const manager=await payload.create({collection:'users',data:{email:`permissions-manager-${suffix}@example.invalid`,password,name:'权限验证临时账号',permissions:[...allPermissions]}});created.push(manager)
 const staff=await payload.create({collection:'users',data:{email:`permissions-editor-${suffix}@example.invalid`,password,name:'内容验证临时账号',permissions:['content']}});created.push(staff)
 const m=await request('/api/users/login',undefined,'POST',{email:manager.email,password}),s=await request('/api/users/login',undefined,'POST',{email:staff.email,password})
 assert.equal(m.status,200);assert.equal(s.status,200);const mt=m.json.token,st=s.json.token
 let response=await request('/api/users',st);assert.equal(response.status,200);assert.equal(response.json.totalDocs,1);assert.equal(response.json.docs[0].id,staff.id)
 response=await request('/api/users',st,'POST',{email:`denied-${suffix}@example.invalid`,password});assert.equal(response.status,403)
 response=await request('/api/users',mt,'POST',{email:`managed-${suffix}@example.invalid`,password,name:'增删改查临时验证',permissions:['inquiries']});assert.equal(response.status,201);const extra=response.json.doc||response.json;assert.ok(extra.id);created.push(extra)
 response=await request(`/api/users/${staff.id}`,st,'PATCH',{permissions:['users']})
 assert.ok([200,403].includes(response.status));assert.deepEqual((await payload.findByID({collection:'users',id:staff.id})).permissions,['content'])
 assert.equal((await request('/api/inquiries',st)).status,403)
 assert.equal((await request('/api/audit-events/export',st)).status,403)
 const managerPage=await request('/super',mt),editorPage=await request('/super',st)
 assert.equal(managerPage.status,200);assert.ok(managerPage.text.includes('新增账号、分配权限及重置密码。'))
 assert.equal(editorPage.status,200);assert.ok(!editorPage.text.includes('新增账号、分配权限及重置密码。'))
 response=await request(`/api/users/${staff.id}`,mt,'PATCH',{permissions:['content','users']});assert.equal(response.status,200)
 assert.ok((await request('/api/users',st)).json.totalDocs>1) // Same token sees current database permissions.
 const nextPassword=randomBytes(24).toString('hex')
 response=await request(`/api/users/${staff.id}`,mt,'PATCH',{permissions:['content']});assert.equal(response.status,200)
 assert.equal((await request('/api/users',st,'POST',{email:`denied-again-${suffix}@example.invalid`,password})).status,403)
 response=await request(`/api/users/${staff.id}`,mt,'PATCH',{password:nextPassword});assert.equal(response.status,200)
 assert.equal((await request('/api/users/login',undefined,'POST',{email:staff.email,password:nextPassword})).status,200)
 assert.equal((await request(`/api/users/${manager.id}`,mt,'DELETE')).status,400)
 const root=(await payload.find({collection:'users',where:{email:{equals:'admin@jyaigreenhouse.com'}},limit:1})).docs[0]
 assert.ok(root)
 assert.equal((await request(`/api/users/${root.id}`,mt,'DELETE')).status,400)
 assert.equal((await request(`/api/users/${root.id}`,mt,'PATCH',{permissions:[]})).status,400)
 assert.equal((await request(`/api/users/${extra.id}`,mt,'DELETE')).status,200)
 created.splice(created.findIndex(doc=>doc.id===extra.id),1)
 console.log('PASS HTTP account management: CRUD, password reset/login, permission grants and revocations with existing token, backend account entry, API denial, no self/root deletion or escalation')
}finally{
 for(const doc of created.reverse()){
  assert.ok(doc.email.endsWith('@example.invalid')&&/^(permissions-manager|permissions-editor|managed)-/.test(doc.email))
  await payload.delete({collection:'users',id:doc.id})
 }
 assert.equal((await payload.find({collection:'users',limit:1})).totalDocs,count)
 await payload.destroy()
}

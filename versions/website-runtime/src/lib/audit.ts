import type { CollectionConfig } from 'payload'
import {hasPermission} from './permissions'

const allowed = new Set(['title','slug','status','_status','translated','summary','body','bodyRich','image','gallery','specs','category','series','location','area','crop','topic','publishedAt','seo','name','email','stage','notes','owner','nextContactAt','followUps','privacyBody','brand','companyName','icp','phone','whatsapp','address','heroTitle','heroDescription','about','demoMode','alt','permissions'])
export function changedFields(previous: Record<string, unknown> = {}, next: Record<string, unknown> = {}) {
  return [...new Set([...Object.keys(previous), ...Object.keys(next)])]
    .filter(key => allowed.has(key) && JSON.stringify(previous[key]) !== JSON.stringify(next[key]))
}
export async function recordAudit(req: any, action: string, resource: string, doc: any, previous?: any) {
  const fields=changedFields(previous,doc)
  const publicValues=new Set(['title','slug','status','translated','category','series','topic','publishedAt','permissions'])
  await req.payload.create({ collection: 'audit-events', overrideAccess: true, req,
    data: {
      actor: req.user ? String(req.user.id) : 'system', action, resource,
      target: String(doc?.id ?? resource), locale: String(req.locale || 'zh'),
      fields: fields.join(', '),
      changes: Object.fromEntries(fields.filter(key=>publicValues.has(key)).map(key=>[key,{before:previous?.[key]??null,after:doc?.[key]??null}])),
      sourceIP: req.headers?.get('x-real-ip') || null,
    } })
}
export function auditHooks(resource: string): CollectionConfig['hooks'] {
  return {
    afterChange: [async ({req,doc,previousDoc,operation}) => {await recordAudit(req,operation,resource,doc,previousDoc);return doc}],
    afterDelete: [async ({req,doc}) => {await recordAudit(req,'delete',resource,doc);return doc}],
  }
}
export function userAuditHooks(): CollectionConfig['hooks'] {
  return {...auditHooks('users'),afterChange:[async({req,doc,previousDoc,operation})=>{
    const passwordChanged=Boolean(req.context.websitePasswordChanged)
    delete req.context.websitePasswordChanged
    await recordAudit(req,passwordChanged&&operation==='update'?'password_change':operation,'users',doc,previousDoc)
    return doc
  }],afterLogin:[async ({req,user})=>{
    const previous=req.user
    try{req.user=user;await recordAudit(req,'login','users',user)}finally{req.user=previous}
    return user
  }]}
}
export const auditCollection: CollectionConfig = {
  slug: 'audit-events', labels: { singular: '操作日志', plural: '操作日志' },
  lockDocuments:false,
  admin: { group: '系统管理', useAsTitle: 'action', defaultColumns: ['createdAt','actor','action','resource','target','fields'] },
  access: { read: ({req}) => hasPermission(req.user,'audit'), create: () => false, update: () => false, delete: () => false },
  endpoints:[{path:'/export',method:'get',handler:async(req:any)=>{
    if(!req.user)return Response.json({error:'请先登录'},{status:401})
    if(!hasPermission(req.user,'audit'))return Response.json({error:'没有查看日志的权限'},{status:403})
    const cell=(v:any)=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,' ').replace(/"/g,'""')+'"'
    const rows=[['时间','账号ID','操作','模块','对象ID','语言','变更字段','来源IP'].map(cell).join(',')]
    let page=1
    for(;;){
      const data=await req.payload.find({collection:'audit-events',req,overrideAccess:false,page,limit:100,sort:'-createdAt'})
      rows.push(...data.docs.map((d:any)=>[d.createdAt,d.actor,d.action,d.resource,d.target,d.locale,d.fields,d.sourceIP].map(cell).join(',')))
      if(!data.hasNextPage||page>=100)break
      page++
    }
    return new Response('\uFEFF'+rows.join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="website-audit.csv"','Cache-Control':'no-store'}})
  }}],
  fields: [
    { name: 'actor', label: '操作账号 ID', type: 'text', required: true, index: true },
    { name: 'action', label: '操作', type: 'text', required: true, index: true },
    { name: 'resource', label: '模块', type: 'text', required: true, index: true },
    { name: 'target', label: '对象 ID', type: 'text', required: true },
    { name: 'locale', label: '语言', type: 'text' },
    { name: 'fields', label: '修改字段（不记录敏感原文）', type: 'textarea' },
    { name: 'changes', label: '内容与权限字段前后差异（不含密码）', type: 'json' },
    { name: 'sourceIP', label: '来源IP（受信反向代理）', type: 'text' },
  ],
}

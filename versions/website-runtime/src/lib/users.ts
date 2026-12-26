import {APIError,type CollectionConfig} from 'payload'
import {userAuditHooks} from './audit'
import {allPermissions,hasPermission,isRoot,permissionOptions,rootAccount} from './permissions'
const manage=({req}:any)=>hasPermission(req.user,'users')
const selfOrManage=({req}:any)=>hasPermission(req.user,'users')?true:req.user?{id:{equals:req.user.id}}:false
export const usersCollection:CollectionConfig={
 slug:'users',labels:{singular:'账号',plural:'账号与权限'},auth:true,
 admin:{useAsTitle:'email',group:'系统管理',defaultColumns:['name','email','permissions','updatedAt']},
 access:{read:selfOrManage,create:manage,update:selfOrManage,delete:manage},
 fields:[
  {name:'name',label:'姓名',type:'text'},
  {name:'permissions',label:'账号权限',type:'select',hasMany:true,options:[...permissionOptions],defaultValue:['content'],
   access:{create:manage,update:manage},
   admin:{description:'勾选允许操作的模块。不勾选任何模块时，该账号只能维护自己的姓名和密码。主管理员账号始终保留全部权限。'}},
 ],
 hooks:{...userAuditHooks(),beforeChange:[async({req,data,originalDoc,operation})=>{
  if(operation==='create' && isRoot(data))data.permissions=[...allPermissions]
  if(operation==='update' && req.user && !hasPermission(req.user,'users') && data.email && data.email!==originalDoc.email)throw new APIError('修改登录邮箱请联系账号管理员',403)
  if(isRoot(originalDoc)){
   if('email' in data && (typeof data.email!=='string'||data.email.toLowerCase()!==rootAccount))throw new APIError('主管理员登录邮箱不能修改',400)
   if(data.permissions!==undefined && (!Array.isArray(data.permissions)||!allPermissions.every(p=>data.permissions.includes(p))))throw new APIError('不能撤销主管理员权限',400)
  }
  if(data.permissions===null)data.permissions=[]
  if(data.password)req.context.websitePasswordChanged=true
  return data
 }],beforeDelete:[async({req,id})=>{
  const target=await req.payload.findByID({collection:'users',id,req,overrideAccess:true})
  if(isRoot(target))throw new APIError('主管理员账号不能删除',400)
  if(req.user && String(req.user.id)===String(id))throw new APIError('不能删除当前登录账号，请由其他账号管理员处理',400)
 }]},
}

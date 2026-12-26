import {getPayload} from 'payload'
import config from '../src/payload.config'
import {allPermissions} from '../src/lib/permissions'
const payload:any=await getPayload({config})
try{
 if(process.env.LEGACY_ACCOUNT_PERMISSION_MIGRATION!=='20261224')throw new Error('只允许在已确认的首次权限升级中运行；不得覆盖后续人工权限分配')
 const users=await payload.find({collection:'users',limit:1000})
 if(users.hasNextPage)throw new Error('账号超过1000，必须先补充分页迁移')
 for(const user of users.docs){
  // One-time legacy migration only. Never run this to overwrite later deliberate restrictions.
  await payload.update({collection:'users',id:user.id,data:{permissions:[...allPermissions]}})
 }
 console.log('PASS legacy account permissions migrated; existing administrator capabilities retained')
}finally{await payload.destroy()}

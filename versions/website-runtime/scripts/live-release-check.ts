import {getPayload} from 'payload'
import {readFileSync,writeFileSync,realpathSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import config from '../src/payload.config'
if(realpathSync('.')!==realpathSync('/opt/jingyang-greenhouse'))throw Error('Active release only')
const p:any=await getPayload({config})
try{
 if(process.argv[2]==='create'){
  const password=randomBytes(24).toString('hex'),email=`ops-check-${Date.now()}@example.invalid`
  const u=await p.create({collection:'users',data:{email,password,name:'部署验收（临时）',permissions:['content','inquiries','settings','audit']}})
  writeFileSync('.ops-check-user.json',JSON.stringify({id:u.id,email,password}),{mode:0o600,flag:'wx'})
  console.log('PASS temporary verification account created')
 }else if(process.argv[2]==='remove'){
  const f=JSON.parse(readFileSync('.ops-check-user.json','utf8')),u=await p.findByID({collection:'users',id:f.id})
  if(u.email!==f.email||!/^ops-check-\d+@example\.invalid$/.test(u.email))throw Error('Unexpected account; refusing removal')
  await p.delete({collection:'users',id:f.id})
  console.log('PASS temporary verification account removed')
 }else throw Error('Unknown action')
}finally{await p.destroy()}

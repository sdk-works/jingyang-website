import {getPayload} from 'payload'
import config from '../src/payload.config'
const payload:any=await getPayload({config})
try{
 const users=await payload.find({collection:'users',where:{email:{equals:'isolated-console@example.invalid'}},limit:1})
 if(!users.docs.length)await payload.create({collection:'users',data:{email:'isolated-console@example.invalid',password:'REDACTED_ARCHIVE_SECRET'}})
 console.log('PASS isolated preview account ready')
}finally{await payload.destroy()}

import {getPayload} from 'payload'
import config from '../src/payload.config'
const payload:any=await getPayload({config})
try{
 for(const collection of ['users','products','projects','media','inquiries','audit-events','translation-jobs']){
  const data=await payload.find({collection,limit:1,depth:0})
  console.log(collection,data.totalDocs)
 }
}finally{await payload.destroy()}

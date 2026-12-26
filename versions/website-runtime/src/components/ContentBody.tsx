import {RichText} from '@payloadcms/richtext-lexical/react'
export default function ContentBody({doc}: {doc:any}) {
  if(doc.bodyRich?.root)return <div className="article-rich"><RichText data={doc.bodyRich}/></div>
  return <>{(doc.body||'').split(/\n\s*\n/).filter(Boolean).map((p:string,i:number)=><p key={i}>{p}</p>)}</>
}

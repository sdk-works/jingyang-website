import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import {cms,imageFor} from '@/lib/cms'
import {ProductGallery} from '@/components/ProductGallery'
import {hasPermission} from '@/lib/permissions'
import {isLocale} from '@/lib/locales'
import ContentBody from '@/components/ContentBody'
export const dynamic='force-dynamic'
export const metadata={title:'内容预览 · 京阳温室',robots:{index:false,follow:false}}
export default async function Preview({params,searchParams}: {params:Promise<{collection:string,id:string}>,searchParams:Promise<{locale?:string}>}){
 const p=await params,q=await searchParams,payload=await cms()
 const {user}=await payload.auth({headers:await headers()})
 if(!hasPermission(user,'content')||!['products','projects','articles'].includes(p.collection))notFound()
 const locale=isLocale(q.locale||'')?q.locale as any:'zh'
 const doc:any=await payload.findByID({collection:p.collection as any,id:p.id,locale,draft:true,overrideAccess:false,user,depth:1}).catch(()=>null)
 if(!doc)notFound()
 const photos=(doc.gallery||[]).flatMap((x:any)=>x.photo?.url?[{url:x.photo.url,alt:x.photo.alt||doc.title}]:[])
 const cover=doc.image||doc.imagePath?imageFor(doc):null
 if(cover&&!photos.some((x:any)=>x.url===cover))photos.unshift({url:cover,alt:doc.title})
 return <section className="container page-content" dir={locale==='ar'?'rtl':'ltr'}><p role="status">草稿预览 · 仅已登录的内容维护人员可见 · 当前语言：{locale}。预览不会发布内容。</p><h1>{doc.title}</h1><p>{doc.summary}</p><article className="detail-body">{photos.length>0&&<ProductGallery locale={locale} photos={photos}/>}<ContentBody doc={doc}/><dl>{(doc.specs||[]).map((x:any,i:number)=><div key={i}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}{doc.location&&<div><dt>项目地点</dt><dd>{doc.location}</dd></div>}{doc.area&&<div><dt>面积</dt><dd>{doc.area}</dd></div>}{doc.crop&&<div><dt>作物</dt><dd>{doc.crop}</dd></div>}</dl></article><a href={`/super/collections/${p.collection}/${p.id}?locale=${locale}`}>返回编辑</a></section>
}

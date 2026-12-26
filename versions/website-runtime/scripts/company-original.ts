import { readFileSync } from 'node:fs'
import { products, projects } from '../research/company-update-20261217/catalogue'
import type { Locale } from '../src/lib/locales'
export const originalMaterials = [...products,...projects].map(material=>{
 const collection = material.category ? 'products' as const : 'projects' as const
 const source = !material.category ? '案例' : material.category==='structure' ? '棚型介绍' : '温室配套系统介绍'
 const rows = JSON.parse(readFileSync(new URL(`../research/company-update-20261217/${source}.json`,import.meta.url),'utf8')) as {text:string}[]
 const headings = new Set([...products,...projects].map(item=>item.title[0]).concat(['冬暖式日光温室','拱棚温室','温室配套系统','京阳案例']))
 const index = rows.findIndex(row=>row.text===material.title[0])
 if(index<0) throw new Error(`Missing original heading: ${material.slug}`)
 const paragraphs:string[]=[]
 for(let i=index+1;i<rows.length && !headings.has(rows[i].text);i++) paragraphs.push(rows[i].text)
 if(!paragraphs.length) throw new Error(`Missing original body: ${material.slug}`)
 return {slug:material.slug,title:material.title[0],collection,category:material.category,source,paragraphs}
})
export const originalMaterial = (slug:string)=>originalMaterials.find(item=>item.slug===slug)
export function originalLocalizedCopy(slug:string,locale:Locale) {
 const original=originalMaterial(slug)
 if(!original) throw new Error(`Unknown original: ${slug}`)
 let title=original.title,paragraphs=original.paragraphs
 if(locale!=='zh') {
  const translations=JSON.parse(readFileSync(new URL(`../research/company-update-20261217/full-translations/${locale}.json`,import.meta.url),'utf8')) as Record<string,{title:string;paragraphs:string[]}>
  const translated=translations[slug]
  if(!translated || translated.paragraphs.length!==paragraphs.length) throw new Error(`Incomplete full translation: ${locale}/${slug}`)
  title=translated.title;paragraphs=translated.paragraphs
 }
 const summary=locale==='zh' ? paragraphs[0].match(/^[\s\S]*?。/)?.[0] || paragraphs[0] : [...new Intl.Segmenter(locale,{granularity:'sentence'}).segment(paragraphs[0])][0].segment.trim()
 return {title,summary,body:paragraphs.join('\n\n'),seo:{title,description:summary}}
}

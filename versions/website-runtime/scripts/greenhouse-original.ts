import { readFileSync } from 'node:fs'
import { products } from '../research/company-update-20261217/catalogue'

// Chinese greenhouse detail copy is taken verbatim from the supplied Word extraction.
// Short introductory cards use the first original sentence; full paragraphs stay in the body.
const rows = JSON.parse(readFileSync(new URL('../research/company-update-20261217/棚型介绍.json', import.meta.url), 'utf8')) as {text:string}[]
const structures = products.filter(product=>product.category==='structure')
const headings = new Set([...structures.map(product=>product.title[0]),'冬暖式日光温室','拱棚温室'])
export const originalGreenhouses = structures.map(product=>{
 const index = rows.findIndex(row=>row.text===product.title[0])
 if(index<0) throw new Error(`Missing greenhouse heading: ${product.title[0]}`)
 const paragraphs:string[]=[]
 for(let i=index+1;i<rows.length && !headings.has(rows[i].text);i++) paragraphs.push(rows[i].text)
 if(!paragraphs.length) throw new Error(`Missing original paragraphs: ${product.title[0]}`)
 const summary = paragraphs[0].match(/^[\s\S]*?。/)?.[0] || paragraphs[0]
 return {slug:product.slug,title:product.title[0],summary,body:paragraphs.join('\n\n'),paragraphs}
})
export const originalGreenhouse = (slug:string)=>originalGreenhouses.find(product=>product.slug===slug)

// Keep the original plain-text field for old content and translation interoperability.
export function plainToRichText(text:string){return {root:{type:'root',version:1,format:'',indent:0,direction:null,children:text.split(/\n\s*\n/).filter(Boolean).map(text=>({type:'paragraph',version:1,format:'',indent:0,direction:null,textFormat:0,textStyle:'',children:[{type:'text',version:1,text,format:0,detail:0,mode:'normal',style:''}]}))}}}
export function richTextEntries(value: any, path = ''): Record<string, string> {
  if (!value || typeof value !== 'object') return {}
  if (Array.isArray(value)) return Object.assign({}, ...value.map((v,i)=>richTextEntries(v,`${path}.${i}`)))
  const result: Record<string,string> = {}
  if (value.type === 'text' && typeof value.text === 'string') result[path+'.text']=value.text
  if(value.children)Object.assign(result,richTextEntries(value.children,path+'.children'))
  if(value.root)Object.assign(result,richTextEntries(value.root,path+'.root'))
  return result
}
export function richTextPlain(value:any):string {
  const walk=(node:any):string=>{
    if(!node||typeof node!=='object')return ''
    if(node.type==='text')return node.text||''
    if(node.type==='linebreak')return '\n'
    const text=(node.children||[]).map(walk).join('')
    return text+(['paragraph','heading','listitem','tablerow'].includes(node.type)?'\n\n':'')
  }
  return walk(value?.root).trim()
}
export function translatedRichText(original:any, texts:Record<string,string>) {
  const expected=richTextEntries(original)
  if(JSON.stringify(Object.keys(expected).sort())!==JSON.stringify(Object.keys(texts||{}).sort()))throw new Error('富文本结构已变化，请重新翻译')
  const result=structuredClone(original)
  for(const [path,value] of Object.entries(texts)){
    if(typeof value!=='string')throw new Error('富文本译文格式错误')
    const parts=path.split('.').filter(Boolean);let target=result
    for(const p of parts.slice(0,-1))target=target[p]
    target[parts.at(-1)!]=value
  }
  return result
}
export function normalizeEditorial({data,originalDoc,req}:any){
  if(!data)return data
  if(typeof data.body==='string'&&!('bodyRich' in data))data.bodyRich=plainToRichText(data.body)
  if(data.bodyRich && !req.context?.translationApply)data.body=richTextPlain(data.bodyRich)
  // Native draft buttons are authoritative. Legacy imports still map their status.
  if(data._status)data.status=data._status==='published'?'published':'draft'
  else if('status' in data)data._status=data.status==='published'?'published':'draft'
  const current={...originalDoc,...data}
  if(current._status==='published' && current.translated && (!current.title?.trim()||!current.summary?.trim()||!current.body?.trim()))throw new Error('发布前请补齐标题、摘要和正文')
  return data
}

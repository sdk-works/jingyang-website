'use client'
import {useEffect,useState} from 'react'
const statuses:Record<string,string>={waiting_config:'等待服务配置',queued:'等待翻译',processing:'翻译中',review:'待人工审核',blocked:'检查未通过',failed:'生成失败',approved:'已审核写入草稿',stale:'原文已更新'}
const languages:Record<string,string>={en:'英语',es:'西班牙语',fr:'法语',ar:'阿拉伯语',ru:'俄语'}
const labels:Record<string,string>={title:'标题',summary:'摘要',body:'正文',richText:'正文排版文字',seo:'搜索设置',description:'描述',location:'地点',crop:'作物',topic:'主题',specs:'规格参数',label:'名称',value:'数值'}
function entries(value:any,prefix:string[]=[]):{path:string[],value:string}[]{
 if(typeof value==='string')return [{path:prefix,value}]
 if(value && typeof value==='object')return Object.entries(value).filter(([key])=>key!=='id').flatMap(([key,v])=>entries(v,[...prefix,key]))
 return []
}
export default function TranslationReview(){
 const [jobs,setJobs]=useState<any[]>([]),[selected,setSelected]=useState<any>(null),[draft,setDraft]=useState<any>({}),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false)
 const [status,setStatus]=useState(''),[language,setLanguage]=useState(''),[query,setQuery]=useState('')
 async function load(){const qs=new URLSearchParams({limit:'100',sort:'-updatedAt'});if(status)qs.set('where[status][equals]',status);if(language)qs.set('where[language][equals]',language);const r=await fetch('/api/translation-jobs?'+qs,{cache:'no-store'});if(!r.ok)throw Error();setJobs((await r.json()).docs)}
 useEffect(()=>{load().catch(()=>setMessage('翻译任务加载失败，请刷新'))},[status,language])
 useEffect(()=>{const f=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',f);return()=>window.removeEventListener('beforeunload',f)},[dirty])
 function mayLeave(){return !dirty||window.confirm('存在尚未保存的审核修改，确定放弃吗？')}
 async function submit(action:'review'|'save-review'|'retry'){
  if(!selected||busy)return
  if(action==='review'&&!window.confirm('确认已核对专业含义、数字、单位和服务承诺？译文将写入目标语言草稿，仍需预览并发布。'))return
  setBusy(true)
  try{const r=await fetch(`/api/translation-jobs/${selected.id}/${action}`,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({confirm:action==='review',result:draft})});const d=await r.json();if(!r.ok){setMessage((d.error||'提交失败')+(d.checks?': '+d.checks.join('；'):''));return}
   setDirty(false);setMessage(action==='review'?'已审核写入目标语言草稿，请打开内容预览并发布。':action==='save-review'?'审核草稿已保存，尚未应用或发布。':'已重新排队')
   if(action==='save-review'){setSelected({...selected,reviewDraft:draft});await load()}else{await load();if(action==='review')setSelected({...selected,status:'approved'});else setSelected(null)}
  }catch{setMessage('提交失败，编辑内容已保留，请重试')}finally{setBusy(false)}
 }
 function edit(path:string[],value:string){const next=structuredClone(draft);let node=next;for(const part of path.slice(0,-1))node=node[part];node[path[path.length-1]]=value;setDraft(next);setDirty(true)}
 function original(path:string[]){let v=selected?.source;for(const part of path)v=v?.[part];return typeof v==='string'?v:''}
 const editable=selected&&['review','blocked'].includes(selected.status)
 const fields=entries(draft).filter(({path})=>path[0]!=='richLayout'&&!(draft.richText&&path[0]==='body'))
 return <section style={{padding:'24px 0'}}><h2>翻译审核</h2><p>1. 保存中文 → 2. 等待翻译 → 3. 保存审核草稿 → 4. 审核写入目标语言草稿 → 5. 预览并发布。</p><label>状态 <select disabled={busy} value={status} onChange={e=>{if(mayLeave()){setSelected(null);setDirty(false);setStatus(e.target.value)}}}><option value="">全部状态</option>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>　<label>语言 <select disabled={busy} value={language} onChange={e=>{if(mayLeave()){setSelected(null);setDirty(false);setLanguage(e.target.value)}}}><option value="">全部语言</option>{Object.entries(languages).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>　<label>标题 <input value={query} onChange={e=>setQuery(e.target.value)}/></label>　<button disabled={busy} onClick={()=>load().catch(()=>setMessage('刷新失败'))}>刷新任务</button><p role="status">{message}</p><p>显示当前筛选最近100条；<a href="/super/collections/translation-jobs">更多任务与分页</a></p><ul>{jobs.filter(x=>(x.source?.title||'').includes(query)).map(job=><li key={job.id}><button disabled={busy} onClick={()=>{if(!mayLeave())return;setSelected(job);setDraft(job.reviewDraft||job.result||{});setDirty(false);setMessage('')}}>{job.source?.title||`内容 #${job.documentId}`} · {languages[job.language]} · {statuses[job.status]}</button></li>)}</ul>{selected&&<div><h3>{languages[selected.language]}译文核对 {dirty?'（有未保存修改）':''}</h3><p>检查结果：{(selected.checks||[]).join('；')||'仍需人工核对专业含义与承诺。'}</p>{fields.map(({path,value})=><div key={path.join('.')} style={{marginBottom:20}}><label>{path[0]==='richText'?'正文文字块 '+(Object.keys(draft.richText||{}).indexOf(path[1])+1):path.map(p=>labels[p]||p).join(' / ')}<p style={{whiteSpace:'pre-wrap'}}>中文：{original(path)}</p><textarea disabled={!editable||busy} dir={selected.language==='ar'?'rtl':'ltr'} aria-label={path.join('.')} rows={path.includes('body')?8:3} style={{width:'100%'}} value={value} onChange={e=>edit(path,e.target.value)}/></label></div>)}<button disabled={busy||!editable} onClick={()=>submit('save-review')}>保存审核草稿</button>　<button disabled={busy||!editable} onClick={()=>submit('review')}>人工审核通过并写入内容草稿</button>　<button disabled={busy||!['failed','blocked','waiting_config'].includes(selected.status)} onClick={()=>submit('retry')}>重新翻译</button><p><a href={`/super/collections/${selected.collection}/${selected.documentId}?locale=${selected.language}`}>打开对应语言内容，预览并发布 →</a></p></div>}</section>
}

'use client'
import {useEffect,useState} from 'react'
export default function InquiryInbox(){
 const [rows,setRows]=useState<any[]>([]),[error,setError]=useState(''),[time,setTime]=useState(''),[counts,setCounts]=useState({fresh:0,due:0})
 useEffect(()=>{let active=true;const load=async()=>{try{const r=await fetch('/api/inquiries/dashboard',{cache:'no-store'});if(!r.ok)throw Error();const d=await r.json();if(active){setRows(d.docs);setCounts({fresh:d.newCount,due:d.dueCount});setTime(new Date().toLocaleTimeString());setError('')}}catch{if(active)setError('待办加载失败，请刷新；不要将空列表当作没有客户。')}};load();const id=setInterval(load,60000);return()=>{active=false;clearInterval(id)}},[])
 const now=Date.now(),fresh=rows.filter(x=>x.stage==='new'),due=rows.filter(x=>x.nextContactAt&&Date.parse(x.nextContactAt)<=now)
 return <section style={{padding:'24px 0'}}><h2>客户跟进待办</h2><p role="status">待联系 {counts.fresh} 条 · 已到跟进时间 {counts.due} 条（全部未结束询盘计数，每分钟刷新；{time||'加载中'}）</p>{error&&<p role="alert">{error}</p>}<p><a href="/super/collections/inquiries">全部询盘与筛选 →</a>　<a href="/super/collections/inquiries?where[stage][equals]=new">查看新询盘 →</a></p><ul>{[...new Map([...due,...fresh].map(x=>[x.id,x])).values()].slice(0,20).map(x=><li key={x.id}><a href={`/super/collections/inquiries/${x.id}`}>{x.name}</a> · {x.owner||'尚未分配负责人'} · {x.nextContactAt?new Date(x.nextContactAt).toLocaleString():'未安排下次联系'}</li>)}</ul><p>提醒仅在已登录工作台显示；外部邮件通知未配置时不会发送。</p></section>
}

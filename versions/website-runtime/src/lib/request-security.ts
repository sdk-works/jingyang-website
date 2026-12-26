// Per-process protection complements the shared nginx limits in deployment/ops-security.conf.
const buckets=new Map<string,{count:number,until:number}>()
export function rateLimit(key:string,limit:number,windowMs:number,now=Date.now()) {
  for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k)
  const current=buckets.get(key)
  if(current&&current.count>=limit)return Math.max(1,Math.ceil((current.until-now)/1000))
  if(current)current.count++
  else {if(buckets.size>=10000)return Math.ceil(windowMs/1000);buckets.set(key,{count:1,until:now+windowMs})}
  return 0
}
export function clientAddress(headers:Headers) {
  // Only trust a header overwritten by the reverse proxy. Never use client X-Forwarded-For.
  return headers.get('x-real-ip')||'unknown'
}

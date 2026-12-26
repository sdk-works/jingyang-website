'use client'
export default function GlobalError({retry}: {error:Error,retry:()=>void}){return <html lang="zh"><head><title>服务暂时不可用 · 京阳温室</title></head><body><h1>服务暂时不可用 / Temporarily unavailable</h1><p>请稍后重试。/ Please try again later.</p><button onClick={()=>retry()}>重试 / Retry</button>　<a href="/zh">返回首页 / Home</a></body></html>}

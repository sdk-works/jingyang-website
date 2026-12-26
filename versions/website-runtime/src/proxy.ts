import { NextRequest, NextResponse } from 'next/server'
import { detectLocale, isLocale } from './lib/locales'
import {clientAddress,rateLimit} from './lib/request-security'
import {notFoundResponse} from './lib/not-found-response'

export async function proxy(request: NextRequest) {
  if(request.nextUrl.pathname==='/api/users/login'&&request.method==='POST'){
    const retry=rateLimit('login:'+clientAddress(request.headers),10,60000)
    if(retry)return NextResponse.json({error:'登录尝试过多，请稍后重试'},{status:429,headers:{'Retry-After':String(retry)}})
  }
  if (request.nextUrl.pathname === '/') {
    const geoHeader = process.env.GEO_COUNTRY_HEADER
    const locale = detectLocale(request.cookies.get('site-language')?.value, request.headers.get('accept-language') || '', geoHeader ? request.headers.get(geoHeader) || '' : '')
    const url = request.nextUrl.clone()
    url.pathname = `/${locale}`
    const response = NextResponse.redirect(url, 307)
    response.headers.set('Cache-Control', 'private, no-store')
    response.headers.set('Vary', 'Accept-Language, Cookie' + (geoHeader ? `, ${geoHeader}` : ''))
    return response
  }
  const parts=request.nextUrl.pathname.split('/').filter(Boolean)
  const publicSections=['products','projects','articles','about','contact','privacy','technology','solutions','services','dealer','resources']
  if(parts.length===1&&!isLocale(parts[0])&&!['api','super','preview','_next','images','media','robots.txt','sitemap.xml','icon.svg','favicon.ico'].includes(parts[0]))return notFoundResponse()
  if(isLocale(parts[0])){
    if(parts.length>3||(parts.length>=2&&!publicSections.includes(parts[1]))||(parts.length===3&&!['products','projects','articles'].includes(parts[1])))return notFoundResponse()
    if(parts.length===3&&request.method==='GET'){
      const origin=process.env.WEBSITE_INTERNAL_ORIGIN||process.env.NEXT_PUBLIC_SERVER_URL
      if(origin)try{
        const lookup=new URL('/api/'+parts[1],origin)
        lookup.search=new URLSearchParams({locale:parts[0],'fallback-locale':'none',depth:'0',limit:'1','where[slug][equals]':decodeURIComponent(parts[2]),'select[id]':'true'}).toString()
        const response=await fetch(lookup,{cache:'no-store',signal:AbortSignal.timeout(3000)})
        if(response.ok){const result=await response.json();if(Array.isArray(result.docs)&&result.docs.length===0)return notFoundResponse()}
      }catch{/* On backend failure, let the ordinary page error boundary handle it. */}
    }
  }
  const headers = new Headers(request.headers)
  const segment = request.nextUrl.pathname.split('/')[1]
  headers.set('x-site-locale', isLocale(segment) ? segment : 'zh')
  return NextResponse.next({ request: { headers } })
}

export const config = { matcher: ['/', '/:locale', '/preview/:path*', '/api/users/login', '/zh/:path*', '/en/:path*', '/es/:path*', '/fr/:path*', '/ar/:path*', '/ru/:path*'] }

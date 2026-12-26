import { NextResponse } from 'next/server'
import { cms } from '@/lib/cms'
import { parseInquiry } from '@/lib/inquiry'
import { siteURL } from '@/lib/seo'
import {clientAddress,rateLimit} from '@/lib/request-security'

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(siteURL()).origin) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
  const wait=rateLimit('inquiry:'+clientAddress(request.headers),10,60000)
  if(wait)return NextResponse.json({code:'RATE_LIMITED',error:'Please wait before submitting again'},{status:429,headers:{'Retry-After':String(wait)}})
  if (Number(request.headers.get('content-length') || 0) > 20000) return NextResponse.json({ error: 'Too large' }, { status: 413 })
  let value: unknown
  try {
    const body = await request.text()
    if (body.length > 20000) return NextResponse.json({ error: 'Too large' }, { status: 413 })
    value = JSON.parse(body)
  } catch { return NextResponse.json({ error: 'Invalid data' }, { status: 400 }) }
  const data = parseInquiry(value)
  if (data === 'spam') return NextResponse.json({ ok: true })
  if (!data) return NextResponse.json({code:'INVALID_FIELDS', error: 'Please provide your name and a valid phone number' }, { status: 400 })
  try {
    const payload = await cms()
    const recent = await payload.count({ collection: 'inquiries', where: { and: [{ or: [{ phoneKey: { equals: data.phoneKey } }, { phone: { equals: data.phone } }] }, { createdAt: { greater_than: new Date(Date.now() - 60_000).toISOString() } }] } })
    if (recent.totalDocs > 0) return NextResponse.json({code:'DUPLICATE', error: 'Please wait before submitting again' }, { status: 429,headers:{'Retry-After':'60'} })
    await payload.create({ collection: 'inquiries', data: { ...data, stage: 'new' }, overrideAccess: true })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Inquiry could not be saved', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json({ error: 'Unable to save inquiry' }, { status: 500 })
  }
}

'use client'
import Link from 'next/link'
import { useState, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { Locale } from '@/lib/locales'
import { copy } from '@/lib/copy'
import {formFeedback} from '@/lib/form-feedback'

export function InquiryForm({ locale, demo }: { locale: Locale; demo: boolean }) {
  const c = copy(locale)
  const [state, setState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [feedback,setFeedback]=useState('')
  const form = useRef<HTMLFormElement>(null)
  return <form ref={form} className="contact-form" onSubmit={async e => {
    e.preventDefault(); if (state === 'sending') return
    setState('sending')
    const data = new FormData(e.currentTarget)
    try {
      const result = await fetch('/api/inquiry', { method: 'POST',signal:AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(data), locale }) })
      if (!result.ok) {const d=await result.json().catch(()=>({}));setFeedback(formFeedback(locale,result.status,d.code));setState('error');return}
      setState('success'); form.current?.reset()
    } catch { setFeedback(formFeedback(locale,0));setState('error') }
  }}>
    {(['name', 'phone'] as const).map(name => <label className={`field-${name}`} key={name}><span>{c[name]} <small>*</small></span><input name={name} type={name === 'phone' ? 'tel' : 'text'} required maxLength={180} autoComplete={name === 'phone' ? 'tel' : 'name'} /></label>)}
    <label className="full">{c.message} <small>{c.optional}</small><textarea name="message" maxLength={5000} placeholder={c.messageHint} /></label>
    <label className="honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
    <p className="form-note full">{c.privacyHint} <Link href={`/${locale}/privacy`}>{c.privacy} ↗</Link></p>
    {state === 'success' && <p role="status" className="form-status">{c.success}</p>}{state === 'error' && <p role="alert" className="form-status error">{feedback}</p>}
    <button type="submit" className="button button-dark full" disabled={state === 'sending'}>{state === 'sending' ? c.submitting : c.submit}<ArrowUpRight size={18} /></button>
    {demo && <p className="form-note full">{c.testNotice}</p>}
  </form>
}

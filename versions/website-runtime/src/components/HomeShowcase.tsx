'use client'
import { t } from '@/lib/translate'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Locale } from '@/lib/locales'

type Slide = { title: string; description: string; image: string; link: string; label: string }
export function HeroCarousel({ slides, locale }: { slides: Slide[]; locale: Locale }) {
  const [active, setActive] = useState(0)
  return <section className="reference-hero" aria-label={locale === 'zh' ? '京阳温室介绍' : t("Jingyang greenhouse introduction", locale)}>{slides.map((slide, i) => <div className="reference-slide" key={i} hidden={i !== active}><img src={slide.image} alt="" width="1000" height="691" fetchPriority={i === 0 ? 'high' : 'auto'} /><div className="container"><span>JINGYANG GREENHOUSE</span><h1>{slide.title}</h1><p>{slide.description}</p><Link className="button button-lime" href={slide.link}>{slide.label}<ArrowUpRight size={18} /></Link></div></div>)}<button className="hero-prev" aria-label={locale === 'zh' ? '上一张' : t("Previous slide", locale)} onClick={() => setActive((active + slides.length - 1) % slides.length)}><ChevronLeft /></button><button className="hero-next" aria-label={locale === 'zh' ? '下一张' : t("Next slide", locale)} onClick={() => setActive((active + 1) % slides.length)}><ChevronRight /></button><div className="slide-dots">{slides.map((_, i) => <button key={i} aria-label={`${locale === 'zh' ? '切换到第' : t("Go to slide ", locale)}${i + 1}${locale === 'zh' ? '张' : ''}`} aria-pressed={active === i} onClick={() => setActive(i)} />)}</div></section>
}
export function ProductShowcase({ items, locale }: { items: { id: number; title: string; slug: string; summary: string; image: string; href?: string }[]; locale: Locale }) {
  const [selected, setSelected] = useState(0)
  const item = items[selected] || items[0]
  if (!item) return null
  return <div className="product-showcase"><div className="product-tabs" role="tablist" aria-label={locale === 'zh' ? '温室产品系列' : t("Greenhouse product series", locale)}>{items.map((a, i) => <button id={`product-tab-${a.id}`} role="tab" aria-selected={selected === i} aria-controls="product-panel" key={a.id} onClick={() => setSelected(i)}>{a.title}</button>)}</div><div className="product-panel" id="product-panel" role="tabpanel" aria-labelledby={`product-tab-${item.id}`}><img src={item.image} alt={item.title} width="1000" height="691" loading="lazy" /><div><span className="eyebrow">JINGYANG GREENHOUSE</span><h3>{item.title}</h3><p>{item.summary}</p><Link className="button button-dark" href={item.href || `/${locale}/products/${item.slug}`}>{locale === 'zh' ? '查看产品详情' : t("View Product", locale)}<ArrowUpRight size={18} /></Link><Link className="underlined-link" href={`/${locale}/products`}>{locale === 'zh' ? '全部温室产品' : t("All Greenhouses", locale)}<ArrowUpRight size={18} /></Link></div></div></div>
}

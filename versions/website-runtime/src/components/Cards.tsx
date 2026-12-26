import Link from 'next/link'
import { ArrowUpRight, MapPin } from 'lucide-react'
import { imageFor } from '@/lib/cms'
import type { Locale } from '@/lib/locales'
import { copy } from '@/lib/copy'
import { catalogueCopy } from '@/lib/catalogue'
import { SystemVisual } from './SystemVisual'

type Item = { id: string | number; title: string; slug: string; summary: string; image?: unknown; imagePath?: string | null; demo?: boolean | null; location?: string | null; category?: string | null }
export function ContentCard({ item, locale, type, index = 0 }: { item: Item; locale: Locale; type: 'products' | 'projects'; index?: number }) {
  const c = copy(locale)
  const hasImage = Boolean(item.image || item.imagePath)
  if(type==='projects' && !hasImage) return <Link className="project-text-card" href={`/${locale}/projects/${item.slug}`}><div className="project-card-top"><span className="project-sequence">{String(index+1).padStart(2,'0')}</span><span className="eyebrow">{catalogueCopy(locale).projectNote}</span><ArrowUpRight size={23}/></div><h3>{item.title}</h3>{item.location && <span className="project-location"><MapPin size={14}/>{item.location}</span>}<p>{item.summary}</p><span className="project-read-more">{c.learnMore}<ArrowUpRight size={17}/></span></Link>
  return <Link className={`content-card ${type === 'projects' ? 'project-card' : ''}`} href={`/${locale}/${type}/${item.slug}`}><div className="card-image">{item.category==='system' && !hasImage ? <SystemVisual compact slug={item.slug} title={item.title}/> : <img src={imageFor(item)} alt={item.title} loading="lazy" width="960" height="720" />}<span className="card-number">{String(index + 1).padStart(2,'0')}</span>{item.demo && type === 'projects' && <span className="demo-badge">{c.demoShort}</span>}<span className="image-arrow"><ArrowUpRight size={22} /></span></div><div className="card-heading"><h3>{item.title}</h3><ArrowUpRight size={20} /></div><p>{item.summary}</p></Link>
}

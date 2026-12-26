import { t } from '@/lib/translate'
import Link from 'next/link'
import { ArrowUpRight, CheckCircle2 } from 'lucide-react'
import type { Locale } from '@/lib/locales'
import { structure } from '@/lib/structure'
import { copy } from '@/lib/copy'
import { settings } from '@/lib/cms'
import { InquiryForm } from './InquiryForm'

export function PageHero({ locale, title, description }: { locale: Locale; title: string; description?: string }) {
  return <section className="page-hero"><img src="/images/company/wenlo-glass-01.webp" alt="" width="1000" height="691" /><div className="container"><h1>{title}</h1>{description && <p>{description}</p>}<div className="breadcrumbs"><Link href={`/${locale}`}>{copy(locale).home}</Link><span>›</span><span>{title}</span></div></div></section>
}
export function SectionHeading({ tag, title, description }: { tag: string; title: string; description?: string }) {
  return <div className="reference-heading"><span className="eyebrow">{tag}</span><h2>{title}</h2>{description && <p>{description}</p>}</div>
}
export function ServiceSection({ locale }: { locale: Locale }) {
  const s = structure(locale)
  return <section className="service-section section"><div className="container service-layout"><img className="service-image" src="/images/company/backfilled-solar-06.webp" alt={locale === 'zh' ? '温室钢结构示例' : copy(locale).products} width="1000" height="691" loading="lazy" /><div><SectionHeading tag={t("TURNKEY SERVICE", locale)} title={s.serviceTitle} description={s.serviceDesc} /><div className="service-accordion">{s.servicesList.map(([id, title, body], i) => <details key={id} id={id} open={i === 0}><summary><span>0{i + 1}</span>{title}<b>+</b></summary><p>{body}</p></details>)}</div><Link className="underlined-link" href={`/${locale}/services`}>{locale === 'zh' ? '了解服务流程' : t("Explore our services", locale)}<ArrowUpRight size={18} /></Link></div></div></section>
}
export async function CompanySection({ locale, showMore = true }: { locale: Locale; showMore?: boolean }) {
  const site = await settings(locale), s = structure(locale)
  return <section className="section container" id="profile"><div className="company-intro"><SectionHeading tag={t("WHO WE ARE", locale)} title={s.whoTitle} /><div className="prose">{(site.about || copy(locale).aboutBody).split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}{showMore && <Link className="underlined-link" href={`/${locale}/about`}>{locale === 'zh' ? '走进京阳温室' : t("More about Jingyang", locale)}<ArrowUpRight size={18} /></Link>}</div></div><div className="company-capabilities">{s.capabilities.map((a, i) => <div key={a}><span>0{i + 1}</span><h3>{a}</h3><CheckCircle2 size={22} /></div>)}</div><img className="company-panorama" src="/images/company/wenlo-glass-01.webp" alt={locale === 'zh' ? '玻璃温室棚型示例' : copy(locale).products} width="1000" height="500" loading="lazy" /></section>
}
const applicationImages: Record<string,string> = {film:'film-multispan-01',solar:'solar-room-04',glass:'wenlo-glass-02','project-1':'double-layer-multispan-02'}
export function SolutionsSection({ locale, detailed = false }: { locale: Locale; detailed?: boolean }) {
  const s = structure(locale)
  return <section className="solutions-section section"><div className="container"><SectionHeading tag={t("GREENHOUSE APPLICATION SOLUTIONS", locale)} title={s.solutionTitle} description={s.solutionDesc} /><div className="application-grid">{s.applications.map(([id, title, desc, img]) => <article className="application-card" key={id} id={id}><img src={`/images/company/${applicationImages[img] || 'wenlo-glass-01'}.webp`} alt={title} width="800" height="600" loading="lazy" /><div><h3>{title}</h3>{detailed && <p>{desc}</p>}<Link href={`/${locale}/${detailed ? 'contact' : `solutions#${id}`}`}>{detailed ? copy(locale).consultation : copy(locale).learnMore}<ArrowUpRight size={18} /></Link></div></article>)}</div></div></section>
}
export function DealerSection({ locale }: { locale: Locale }) {
  const s = structure(locale)
  return <section className="dealer-section section"><div className="container dealer-layout"><div><SectionHeading tag={t("GROW WITH JINGYANG", locale)} title={s.dealerTitle} description={s.dealerDesc} /><Link className="button button-dark" href={`/${locale}/contact`}>{locale === 'zh' ? '洽谈项目合作' : t("Discuss Cooperation", locale)}<ArrowUpRight size={18} /></Link></div><div className="cooperation-grid">{s.cooperation.map((a, i) => <div key={a}><span>0{i + 1}</span><h3>{a}</h3><p>{s.servicesList[i][2]}</p></div>)}</div></div></section>
}
export function ProjectCTA({ locale }: { locale: Locale }) {
  return <section className="project-cta"><div className="container"><h2>{locale === 'zh' ? '准备开始你的温室建设计划？' : t("Ready To Start Your Greenhouse Project?", locale)}</h2><Link className="button button-lime" href={`/${locale}/contact`}>{copy(locale).consultation}<ArrowUpRight size={18} /></Link></div></section>
}
export async function ContactSection({ locale }: { locale: Locale }) {
  const site = await settings(locale), s = structure(locale)
  return <section className="reference-contact section" id="inquiry"><div className="container"><SectionHeading tag={t("CONTACT US", locale)} title={s.contactTitle} description={s.contactDesc} /><div className="reference-contact-grid"><div><h3>{site.companyName || site.brand}</h3><p>{site.address}</p>{site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}{site.phone && <a href={`tel:${site.phone.replace(/[^+\d]/g, '')}`}>{site.phone}</a>}</div><InquiryForm locale={locale} demo={Boolean(site.demoMode)} /></div></div></section>
}

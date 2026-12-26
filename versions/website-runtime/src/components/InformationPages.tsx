import { t } from '@/lib/translate'
import Link from 'next/link'
import { ArrowUpRight, CheckCircle2 } from 'lucide-react'
import { content, settings } from '@/lib/cms'
import { copy } from '@/lib/copy'
import { structure } from '@/lib/structure'
import { companyRegions } from '@/lib/catalogue'
import type { Locale } from '@/lib/locales'
import { PageHero, CompanySection, SectionHeading, ServiceSection, SolutionsSection, DealerSection, ContactSection, ProjectCTA } from './ReferenceSections'

export async function AboutPage({ locale }: { locale: Locale }) {
  const s = structure(locale), c = copy(locale), site = await settings(locale), zh = locale === 'zh'
  const anchors = [['profile', zh ? '公司介绍' : t("Company Profile", locale)], ['culture', s.culture], ...(site.demoMode ? [['history', s.history], ['team', s.team]] : []), ['market', s.market], ['advantages', zh ? '服务优势' : t("Service Advantages", locale)]]
  return <><PageHero locale={locale} title={c.about} /><nav className="section-navigation" aria-label={zh ? '关于我们栏目' : t("About sections", locale)}><div className="container">{anchors.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</div></nav>
    <CompanySection locale={locale} showMore={false} />
    <section className="culture-section section" id="culture"><div className="container"><SectionHeading tag={t("CORPORATE CULTURE", locale)} title={s.culture} /><div className="culture-layout"><div><h3>{s.cultureTitle}</h3><p>{s.cultureBody}</p></div><div className="culture-values">{s.capabilities.map(a => <div key={a}><CheckCircle2 size={24} /><h4>{a}</h4></div>)}</div></div></div></section>
    {site.demoMode && <section className="section container pending-section"><div id="history"><SectionHeading tag={t("DEVELOPMENT HISTORY", locale)} title={s.history} /><div className="pending-panel"><span>{zh ? '资料待补充' : t("Awaiting Company Information", locale)}</span><p>{s.historyPending}</p></div></div><div id="team"><SectionHeading tag={t("TEAM & CREDENTIALS", locale)} title={s.team} /><div className="pending-panel"><span>{zh ? '资料待补充' : t("Awaiting Company Information", locale)}</span><p>{s.teamPending}</p></div></div></section>}
    <section className="market-section section" id="market"><div className="container market-layout"><div><SectionHeading tag={t("OUR MARKETS", locale)} title={s.marketTitle} description={s.marketBody} /><div className="region-tags">{companyRegions(locale).map(a => <span key={a}>{a}</span>)}</div></div><img src="/images/company/double-layer-multispan-02.webp" alt={c.products} width="800" height="600" loading="lazy" /></div></section>
    <section className="section container" id="advantages"><SectionHeading tag={t("OUR SERVICE ADVANTAGES", locale)} title={zh ? '让每一环节服务于项目需求' : t("Every Step Around Your Project", locale)} /><div className="advantages-grid">{s.servicesList.map(([id, title, body], i) => <article key={id}><span>0{i + 1}</span><h3>{title}</h3><p>{body}</p><Link href={`/${locale}/services#${id}`}>{c.learnMore}<ArrowUpRight size={16} /></Link></article>)}</div></section>
    <ContactSection locale={locale} />
  </>
}
export async function InformationPage({ locale, section }: { locale: Locale; section: string }) {
  const s = structure(locale), c = copy(locale), title = s[section as 'solutions' | 'services' | 'dealer' | 'resources']
  if (section === 'solutions') return <><PageHero locale={locale} title={title} description={s.solutionDesc} /><SolutionsSection locale={locale} detailed /><ProjectCTA locale={locale} /><ContactSection locale={locale} /></>
  if (section === 'services') return <><PageHero locale={locale} title={title} description={s.serviceDesc} /><ServiceSection locale={locale} /><section className="section container"><SectionHeading tag={t("PROJECT WORKFLOW", locale)} title={locale === 'zh' ? '从需求沟通到项目交付' : t("From Requirements To Delivery", locale)} /><div className="advantages-grid">{s.servicesList.map(([id, name, desc], i) => <article key={id}><span>0{i + 1}</span><h3>{name}</h3><p>{desc}</p></article>)}</div></section><ContactSection locale={locale} /></>
  if (section === 'dealer') return <><PageHero locale={locale} title={title} /><DealerSection locale={locale} /><ContactSection locale={locale} /></>
  const articles = await content('articles', locale)
  return <><PageHero locale={locale} title={title} description={c.articlesIntro} /><section className="section container"><SectionHeading tag={t("TECHNICAL ARTICLES", locale)} title={c.articles} /><Link className="principles-resource-link" href={`/${locale}/technology`}><div><h3>{locale === 'zh' ? '温室原理动画' : t("How Greenhouses Work", locale)}</h3><p>{locale === 'zh' ? '探索通风、湿帘风机、遮阳与水肥滴灌的交互示意。' : t("Explore ventilation, pad and fan cooling, shading and drip fertigation.", locale)}</p></div><ArrowUpRight size={24} /></Link><div className="article-grid">{articles.docs.map(a => <Link className="article-card" key={a.id} href={`/${locale}/articles/${a.slug}`}><h3>{a.title}</h3><p>{a.summary}</p><span className="article-bottom">{c.learnMore}<ArrowUpRight size={18} /></span></Link>)}</div></section><section className="faq-section section" id="faq"><div className="container"><SectionHeading tag={t("FREQUENTLY ASKED QUESTIONS", locale)} title={s.faqTitle} /><div className="faq-list">{s.faqs.map(([q, a]) => <details key={q}><summary>{q}<span>+</span></summary><p>{a}</p></details>)}</div></div></section><ContactSection locale={locale} /></>
}

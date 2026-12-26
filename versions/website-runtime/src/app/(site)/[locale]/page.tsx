import { t } from '@/lib/translate'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { content, settings, imageFor } from '@/lib/cms'
import { copy } from '@/lib/copy'
import { structure } from '@/lib/structure'
import { catalogueCopy, greenhouseGroups, greenhouseGroup } from '@/lib/catalogue'
import {isLocale,type Locale} from '@/lib/locales'
import {notFound} from 'next/navigation'
import { metadata } from '@/lib/seo'
import { GreenhousePrinciples } from '@/components/GreenhousePrinciples'
import { ContentCard } from '@/components/Cards'
import { HeroCarousel, ProductShowcase } from '@/components/HomeShowcase'
import { SectionHeading, ServiceSection, CompanySection, SolutionsSection, DealerSection, ProjectCTA, ContactSection } from '@/components/ReferenceSections'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const {locale}=await params
  if(!isLocale(locale))return {title:'页面未找到 · 京阳温室',robots:{index:false,follow:false}}
  const c=copy(locale),site=await settings(locale)
  return metadata(locale, site.seo?.title || `${site.brand} · ${c.products}`, site.seo?.description || c.heroDesc)
}
export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const {locale}=await params
  if(!isLocale(locale))notFound()
  const c=copy(locale),s=structure(locale),zh=locale==='zh'
  const [site, products, projects, articles] = await Promise.all([settings(locale), content('products', locale), content('projects', locale, 4), content('articles', locale, 4)])
  const catalogue = catalogueCopy(locale)
  const featured = greenhouseGroups.flatMap(group => { const p = products.docs.find(p => greenhouseGroup(p.slug,p.series) === group.id); return p ? [{ id:p.id, title:catalogue[group.id], slug:p.slug, summary:p.summary, image:imageFor(p), href:`/${locale}/products?group=${group.id}` }] : [] })
  const systems = products.docs.filter(p => p.category === 'system')
  const slides = [
    { title: zh ? '温室设计、建造与配套\n一体化项目服务' : t("Greenhouse Design, Construction\n& Supporting Systems", locale), description: site.heroDescription || c.heroDesc, image: '/images/company/wenlo-glass-01.webp', link: `/${locale}/products`, label: c.explore },
    { title: s.solutionTitle, description: s.solutionDesc, image: '/images/company/double-layer-multispan-02.webp', link: `/${locale}/solutions`, label: s.solutions },
    { title: s.serviceTitle, description: s.serviceDesc, image: '/images/company/backfilled-solar-06.webp', link: `/${locale}/services`, label: s.services },
  ]
  if (site.heroTitle) slides[0].title = site.heroTitle
  return <>
    <HeroCarousel slides={slides} locale={locale} />
    <section className="section container" id="products"><SectionHeading tag={t("PRODUCT SERIES", locale)} title={s.productTitle} description={c.productsIntro} /><ProductShowcase locale={locale} items={featured} /></section>
    <section className="systems-section section"><div className="container"><div className="section-top"><SectionHeading tag="GROWING SYSTEMS" title={catalogue.systems} description={catalogue.systemsIntro}/><Link className="underlined-link" href={`/${locale}/products?category=system`}>{c.learnMore}<ArrowUpRight size={18}/></Link></div><div className="systems-grid">{systems.map((item,index)=><ContentCard key={item.id} item={item} locale={locale} type="products" index={index}/>)}</div></div></section>
    <GreenhousePrinciples locale={locale} />
    <ServiceSection locale={locale} />
    <section className="section container" id="projects"><div className="section-top"><SectionHeading tag={t("SUCCESS PROJECTS", locale)} title={zh ? '走进京阳温室工程案例' : t("Explore Jingyang Greenhouse Projects", locale)} description={c.projectsIntro} /><Link className="underlined-link" href={`/${locale}/projects`}>{c.allProjects}<ArrowUpRight size={18} /></Link></div><div className="project-grid">{projects.docs.map((item, index) => <ContentCard key={item.id} item={item} locale={locale} type="projects" index={index} />)}</div></section>
    <ProjectCTA locale={locale} />
    <CompanySection locale={locale} />
    <SolutionsSection locale={locale} />
    <DealerSection locale={locale} />
    <section className="knowledge-section"><div className="container"><div className="section-top"><SectionHeading tag={t("NEWS & KNOWLEDGE", locale)} title={zh ? '温室技术与项目知识' : t("Greenhouse News & Knowledge", locale)} description={c.articlesIntro} /><Link className="underlined-link" href={`/${locale}/resources`}>{s.resources}<ArrowUpRight size={18} /></Link></div><div className="article-grid">{articles.docs.map(item => <Link className="article-card" key={item.id} href={`/${locale}/articles/${item.slug}`}><img className="news-image" src={imageFor(item)} alt={item.title} width="800" height="600" loading="lazy" /><span className="article-meta">{item.topic || 'INSIGHT'}</span><h3>{item.title}</h3><p>{item.summary}</p><span className="article-bottom">{c.learnMore}<ArrowUpRight size={22} /></span></Link>)}</div></div></section>
    <ContactSection locale={locale} />
  </>
}

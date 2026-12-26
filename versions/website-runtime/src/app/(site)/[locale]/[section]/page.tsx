import { t } from '@/lib/translate'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { ContentCard } from '@/components/Cards'
import { content, settings, type ContentCollection } from '@/lib/cms'
import { copy } from '@/lib/copy'
import {isLocale,type Locale} from '@/lib/locales'
import { metadata } from '@/lib/seo'
import { structure } from '@/lib/structure'
import { catalogueCopy, greenhouseGroups, greenhouseGroup } from '@/lib/catalogue'
import { AboutPage, InformationPage } from '@/components/InformationPages'
import { PageHero, SectionHeading, ContactSection } from '@/components/ReferenceSections'

type Args = { params: Promise<{ locale: Locale; section: string }>; searchParams: Promise<{ category?: string; group?: string }> }
const sections = ['products', 'projects', 'articles']
const information = ['solutions', 'services', 'dealer', 'resources']
export async function generateMetadata({ params }: Args) {
  const {locale,section}=await params
  if(!isLocale(locale)||(!sections.includes(section)&&!information.includes(section)&&!['about','privacy'].includes(section)))return {title:'页面未找到 · 京阳温室',robots:{index:false,follow:false}}
  const c=copy(locale)
  const s = structure(locale)
  const title = information.includes(section) ? s[section as 'solutions' | 'services' | 'dealer' | 'resources'] : section === 'products' ? c.products : section === 'projects' ? c.cases : section === 'articles' ? c.articles : section === 'about' ? c.about : c.privacy
  const site = section === 'about' ? await settings(locale) : null
  const description = section === 'solutions' ? s.solutionDesc : section === 'services' ? s.serviceDesc : section === 'dealer' ? s.dealerDesc : section === 'resources' || section === 'articles' ? c.articlesIntro : section === 'products' ? c.productsIntro : section === 'projects' ? c.projectsIntro : site?.about || c.aboutBody
  return metadata(locale, title, description, `/${section}`)
}
export default async function Page({ params, searchParams }: Args) {
  const { locale, section } = await params, c = copy(locale)
  if (!sections.includes(section) && section !== 'about' && section !== 'privacy' && !information.includes(section)) notFound()
  if (section === 'about') return <AboutPage locale={locale} />
  if (information.includes(section)) return <InformationPage locale={locale} section={section} />
  if(section==='privacy'){const site=await settings(locale);if(site.privacyBody?.trim())return <><Intro locale={locale} title={c.privacy}/><section className="container page-content"><div className="prose">{site.privacyBody.split(/\n\s*\n/).map((p:string,i:number)=><p key={i}>{p}</p>)}</div></section></>}
  if (section === 'privacy') return <><Intro locale={locale} title={c.privacy} /><section className="container page-content"><div className="prose"><h2>{locale === 'zh' ? '项目咨询信息的使用' : t("How inquiry information is used", locale)}</h2><p>{locale === 'zh' ? '咨询表单仅要求填写姓名和电话号码，需求留言可以不填。信息用于回复咨询与项目沟通，保存在本网站的内容管理系统，仅供获授权的管理员访问。' : t("The inquiry form requires only your name and phone number. Your message is optional. These details are stored in the website CMS and are accessible to authorized administrators to respond to your inquiry.", locale)}</p><p>{locale === 'zh' ? '语言选择会保存在一个为期一年的第一方 Cookie 中，用来记住你主动选择的界面语言。本地预览不接入广告分析或营销跟踪。' : t("A first-party cookie remembers your chosen interface language for one year. This local preview does not use advertising analytics or marketing trackers.", locale)}</p><p>{locale === 'zh' ? '当前为演示环境，请不要提交真实敏感信息。正式上线前，公司需补充隐私联系人、数据保存期限、删除申请渠道及适用的数据处理说明。' : t("This is a demonstration environment. Please do not submit sensitive information. Before launch, the company must provide its privacy contact, retention period, deletion request channel and applicable data processing details.", locale)}</p></div></section></>
  const collection = section as ContentCollection
  const items = await content(collection, locale)
  const title = section === 'products' ? c.products : section === 'projects' ? c.cases : c.articles
  const description = section === 'products' ? c.productsIntro : section === 'projects' ? c.projectsIntro : c.articlesIntro
  const {category,group} = await searchParams
  const catalogue = catalogueCopy(locale)
  const selectedGroup = greenhouseGroups.find(item => item.id===group)
  const docs = section === 'products' ? items.docs.filter(doc => selectedGroup ? greenhouseGroup(doc.slug,'series' in doc ? doc.series : undefined)===selectedGroup.id : !['structure','system'].includes(category || '') || ('category' in doc && doc.category===category)) : items.docs
  if (section === 'products') {
    const groups = selectedGroup ? [selectedGroup] : category==='system' ? [] : greenhouseGroups
    const systems = docs.filter(doc=>'category' in doc && doc.category==='system')
    const ungrouped = docs.filter(doc=>'category' in doc && doc.category==='structure' && !greenhouseGroup(doc.slug,'series' in doc ? doc.series : undefined))
    return <><Intro locale={locale} title={selectedGroup ? catalogue[selectedGroup.id] : category==='system' ? catalogue.systems : title} description={description}/>
      <section className="section container">
        <nav className="filter-links catalogue-filters" aria-label={locale==='zh'?'产品分类':t('Product categories',locale)}>
          <Link className={!selectedGroup && !category?'selected':''} href={`/${locale}/products`}>{c.all}</Link>
          {greenhouseGroups.map(item=><Link className={selectedGroup?.id===item.id?'selected':''} key={item.id} href={`/${locale}/products?group=${item.id}`}>{catalogue[item.id]}</Link>)}
          <Link className={!selectedGroup && category==='system'?'selected':''} href={`/${locale}/products?category=system`}>{catalogue.systems}</Link>
        </nav>
        {groups.map(group=>{
          const entries=docs.filter(doc=>greenhouseGroup(doc.slug,'series' in doc ? doc.series : undefined)===group.id)
          if(!entries.length) return null
          return <section className="catalogue-series" key={group.id}><div className="catalogue-series-heading"><h2>{catalogue[group.id]}</h2><span>{String(entries.length).padStart(2,'0')}</span></div><div className={`product-grid${entries.length===1?' single-product':''}`}>{entries.map((doc,index)=><ContentCard key={doc.id} item={doc} locale={locale} type="products" index={index}/>)}</div></section>
        })}
        {ungrouped.length>0 && <div className="product-grid catalogue-series">{ungrouped.map((doc,index)=><ContentCard key={doc.id} item={doc} locale={locale} type="products" index={index}/>)}</div>}
        {systems.length>0 && <section className="catalogue-series"><SectionHeading tag="GROWING SYSTEMS" title={catalogue.systems} description={catalogue.systemsIntro}/><div className="systems-grid">{systems.map((doc,index)=><ContentCard key={doc.id} item={doc} locale={locale} type="products" index={index}/>)}</div></section>}
        {docs.length===0 && <p className="empty-state">{c.empty}</p>}
      </section><ContactSection locale={locale}/></>
  }
  return <><Intro locale={locale} title={title} description={description} /><section className="container page-content">{docs.length === 0 ? <p className="empty-state">{c.empty}</p> : section === 'articles' ? <div className="article-grid listing-grid">{docs.map(doc => <Link className="article-card" key={doc.id} href={`/${locale}/articles/${doc.slug}`}><span className="eyebrow">{'topic' in doc ? doc.topic : 'INSIGHT'}</span><h3>{doc.title}</h3><p>{doc.summary}</p><span className="article-bottom">{c.learnMore}<ArrowUpRight size={20} /></span></Link>)}</div> : <div className={'project-grid listing-grid'}>{docs.map((doc, index) => <ContentCard key={doc.id} item={doc} locale={locale} type={section as 'products' | 'projects'} index={index} />)}</div>}</section></>
}
function Intro({ locale, title, description }: { locale: Locale; title: string; description?: string }) {
  return <PageHero locale={locale} title={title} description={description} />
}

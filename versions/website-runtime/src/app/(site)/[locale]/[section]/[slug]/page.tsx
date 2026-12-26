import { t } from '@/lib/translate'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { entry, imageFor, type ContentCollection } from '@/lib/cms'
import { copy } from '@/lib/copy'
import { isLocale, locales, type Locale } from '@/lib/locales'
import { metadata } from '@/lib/seo'
import ContentBody from '@/components/ContentBody'
import { ProductGallery } from '@/components/ProductGallery'
import { SystemVisual } from '@/components/SystemVisual'

type Args = { params: Promise<{ locale: Locale; section: string; slug: string }> }
async function load(params: Args['params']) {
  const { locale, section, slug } = await params
  if (!['products', 'projects', 'articles'].includes(section)) notFound()
  const doc = await entry(section as ContentCollection, locale, slug)
  if (!doc) notFound()
  return { locale, section: section as ContentCollection, slug, doc }
}
export async function generateMetadata({ params }: Args) {
  const {locale,section,slug}=await params
  if(!isLocale(locale)||!['products','projects','articles'].includes(section))return {title:'页面未找到 · 京阳温室',robots:{index:false,follow:false}}
  const doc=await entry(section as ContentCollection,locale,slug)
  if(!doc)return {title:'页面未找到 · 京阳温室',robots:{index:false,follow:false}}
  const available = await Promise.all(locales.map(async language => (await entry(section as ContentCollection, language, slug)) ? language : null))
  return metadata(locale, doc.seo?.title || doc.title, doc.seo?.description || doc.summary, `/${section}/${slug}`, available.filter((language): language is Locale => Boolean(language)))
}
export default async function Page({ params }: Args) {
  const { locale, section, doc } = await load(params), c = copy(locale)
  const sectionName = section === 'products' ? c.products : section === 'projects' ? c.cases : c.articles
  const specs: { label: string; value: string }[] = 'specs' in doc && doc.specs ? [...doc.specs] : []
  if ('location' in doc && doc.location) specs.push({ label: c.location, value: doc.location })
  if ('area' in doc && doc.area) specs.push({ label: c.area, value: doc.area })
  if ('crop' in doc && doc.crop) specs.push({ label: c.crop, value: doc.crop })
  const photos = 'gallery' in doc && doc.gallery ? doc.gallery.flatMap(item => typeof item.photo === 'object' && item.photo.url ? [{url:item.photo.url,alt:item.photo.alt}] : []) : []
  const cover = doc.image || doc.imagePath ? imageFor(doc) : null
  if (cover) { const index=photos.findIndex(photo=>photo.url===cover); if(index>0) photos.unshift(...photos.splice(index,1)); else if(index<0) photos.unshift({url:cover,alt:doc.title}) }
  return <><section className="page-intro"><div className="container"><div className="breadcrumbs"><Link href={`/${locale}`}>{c.home}</Link><span>/</span><Link href={`/${locale}/${section}`}>{sectionName}</Link><span>/</span><span>{doc.title}</span></div><h1>{doc.title}</h1><p>{doc.summary}</p></div></section><section className="container page-content"><div className="detail-grid"><article className="detail-body">{doc.demo && <div className="detail-demo">{locale === 'zh' ? '演示内容：配置及图片用于网站方案展示，不代表本公司的已交付项目、正式产品参数或商业承诺。' : t("Illustrative content: specifications and stock photos demonstrate the website concept. They are not evidence of delivered company projects or a commercial specification.", locale)}</div>}{section==='products' && photos.length ? <ProductGallery locale={locale} photos={photos}/> : cover ? <img className="detail-image" src={cover} alt={doc.title} width="1200" height="800"/> : section==='products' && 'category' in doc && doc.category==='system' ? <SystemVisual slug={doc.slug} title={doc.title}/> : null}<h2>{c.details}</h2><ContentBody doc={doc}/><Link className="underlined-link" href={`/${locale}/${section}`}>← {c.back}</Link></article><aside className="detail-aside"><span className="eyebrow">{t("YOUR NEXT GREENHOUSE", locale)}</span><h2>{specs.length ? c.specs : c.consultation}</h2>{specs.length > 0 && <dl>{specs.map((spec, i) => <div key={i}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl>}<Link className="button button-dark" href={`/${locale}/contact`}>{c.cta}<ArrowUpRight size={17} /></Link></aside></div></section></>
}

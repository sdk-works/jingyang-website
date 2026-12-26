import { t } from '@/lib/translate'
import type { Locale } from '@/lib/locales'
import { metadata } from '@/lib/seo'
import { principleModes, principlesCopy } from '@/lib/greenhouse-principles'
import { GreenhousePrinciples } from '@/components/GreenhousePrinciples'
import { PageHero, ContactSection } from '@/components/ReferenceSections'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params, c = principlesCopy(locale)
  return metadata(locale, c.pageTitle, c.intro, '/technology')
}
export default async function TechnologyPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params, c = principlesCopy(locale)
  return <><PageHero locale={locale} title={c.pageTitle} description={c.intro} /><GreenhousePrinciples locale={locale} full /><section className="section container"><div className="principles-reading-title"><span className="eyebrow" style={{ justifyContent: 'center' }}>{t("AIR · LIGHT · WATER", locale)}</span><h2>{locale === 'zh' ? '理解系统，再选择配置' : t("Understand The Systems Before Choosing Equipment", locale)}</h2></div><div className="principles-reading">{principleModes.map((mode, index) => <article key={mode} id={mode}><span className="eyebrow">0{index+1} / {c.modes[mode].name}</span><h2>{c.modes[mode].name}</h2><p>{c.modes[mode].description}</p><p>{c.modes[mode].observation}</p></article>)}</div></section><ContactSection locale={locale} /></>
}

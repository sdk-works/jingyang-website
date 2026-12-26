import { t } from '@/lib/translate'
import { PageHero } from '@/components/ReferenceSections'
import { InquiryForm } from '@/components/InquiryForm'
import { settings } from '@/lib/cms'
import { copy } from '@/lib/copy'
import type { Locale } from '@/lib/locales'
import { metadata } from '@/lib/seo'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params, c = copy(locale)
  return metadata(locale, c.contact, c.contactIntro, '/contact')
}
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params, c = copy(locale), site = await settings(locale)
  return <><PageHero locale={locale} title={locale === 'zh' ? '联系我们' : t("Contact Us", locale)} description={c.contactIntro} /><section className="container page-content contact-grid"><aside className="contact-side"><span className="eyebrow">LET’S GROW TOGETHER</span><h2>{c.ctaTitle}</h2><p>{c.ctaDesc}</p><div className="contact-details">{site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}{site.phone && <a href={`tel:${site.phone.replace(/[^+\d]/g, '')}`}>{site.phone}</a>}{site.whatsapp && /^\d{5,15}$/.test(site.whatsapp) && <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}{site.address && <p>{site.address}</p>}</div></aside><InquiryForm locale={locale} demo={Boolean(site.demoMode)} /></section></>
}

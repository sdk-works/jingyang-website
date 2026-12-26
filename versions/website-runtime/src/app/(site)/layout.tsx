import { t } from '@/lib/translate'
import { headers } from 'next/headers'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { settings } from '@/lib/cms'
import { isLocale, localeInfo } from '@/lib/locales'
import { copy } from '@/lib/copy'
import './site.css'
import './navigation.css'
import './principles.css'
import './international.css'
import './catalogue.css'

export default async function Layout({ children }: { children: React.ReactNode }) {
  const language = (await headers()).get('x-site-locale') || 'zh'
  const locale = isLocale(language) ? language : 'zh'
  const site = await settings(locale)
  return <html lang={localeInfo[locale].lang} dir={localeInfo[locale].dir}><body><a className="skip-link" href="#main">{locale === 'zh' ? '跳到正文' : t("Skip to content", locale)}</a><Header locale={locale} brand={site.brand || 'GREENHOUSE'} /><main id="main">{children}</main><Footer locale={locale} brand={site.brand || 'GREENHOUSE'} email={site.email} phone={site.phone} address={site.address} companyName={site.companyName} icp={site.icp} />{site.demoMode && <div className="preview-note"><span />{copy(locale).demo}</div>}</body></html>
}

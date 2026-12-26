import { t } from '@/lib/translate'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Brand } from './Header'
import type { Locale } from '@/lib/locales'
import { copy } from '@/lib/copy'
import { navigation } from '@/lib/structure'

export function Footer({ locale, brand, email, phone, address, companyName, icp }: { locale: Locale; brand: string; email?: string | null; phone?: string | null; address?: string | null; companyName?: string | null; icp?: string | null }) {
  const c = copy(locale)
  return <footer className="site-footer"><div className="container footer-grid"><div><Link href={`/${locale}`}><Brand name={brand} /></Link><p>{c.footerDesc}</p><span className="footer-caption">{t("STRUCTURES · SYSTEMS · SOLUTIONS", locale)}</span></div><div><h3>{c.footerNav}</h3>{navigation(locale).map(item => <Link key={item.path} href={`/${locale}${item.path}`}>{item.label}</Link>)}</div><div><h3>{c.footerContact}</h3>{email ? <a href={`mailto:${email}`}>{email}<ArrowUpRight size={14} /></a> : <p>{c.footerNote}</p>}{phone && <a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a>}{address && <p>{address}</p>}<Link href={`/${locale}/contact`}>{c.contact}<ArrowUpRight size={14} /></Link></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} {companyName || brand}</span><Link href={`/${locale}/privacy`}>{c.privacy}</Link><span>{icp && <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">{icp}</a>}</span></div></footer>
}

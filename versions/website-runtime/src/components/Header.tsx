'use client'
import { t } from '@/lib/translate'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Building2, ChevronDown, Globe2, Leaf, Menu, Wrench, X } from 'lucide-react'
import type { Locale } from '@/lib/locales'
import { languagePath, locales, localeInfo } from '@/lib/locales'
import { copy } from '@/lib/copy'
import { navigation } from '@/lib/structure'
import { greenhouseGroups } from '@/lib/catalogue'

export function Brand({ name = '京阳温室科技' }: { name?: string }) {
  return <span className="brand"><img className="brand-logo" src="/images/jingyang/brand-mark.png" width="44" height="44" alt="" /><span>{name}<small>JINGYANG GREENHOUSE</small></span></span>
}
const desktopHover = () => window.matchMedia('(min-width: 1301px) and (hover: hover) and (pointer: fine)').matches
const productImages = greenhouseGroups.map(group => group.image)
export function Header({ locale, brand }: { locale: Locale; brand: string }) {
  const c = copy(locale), pathname = usePathname(), zh = locale === 'zh'
  const [menu, setMenu] = useState(false)
  const [languages, setLanguages] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const header = useRef<HTMLElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const nav = navigation(locale)
  function cancelClose() { if (closeTimer.current) clearTimeout(closeTimer.current) }
  function closeAll() { cancelClose(); setExpanded(null); setMenu(false); setLanguages(false) }
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) closeAll() }
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const item = (document.activeElement as HTMLElement)?.closest('.nav-item')
      if (item && expanded) (item.querySelector('.submenu-toggle') as HTMLButtonElement)?.focus()
      closeAll()
    }
    const resize = () => closeAll()
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', resize)
    return () => { cancelClose(); document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); window.removeEventListener('resize', resize) }
  }, [expanded])
  const descriptions: Record<string, string> = zh ? {
    '/products': '从玻璃到薄膜，找到适合种植需求的温室。', '/solutions': '以作物与当地气候为起点，规划种植空间。', '/services': '衔接设计、材料、建设与后续技术支持。', '/about': '了解京阳的企业理念、项目经验与服务。', '/resources': '为温室选型与项目建设，多了解一点。',
  } : {
    '/products': t("Find the right structure for the way you grow.", locale), '/solutions': t("Plan your growing space around crops and climate.", locale), '/services': t("Connect design, materials, construction and support.", locale), '/about': t("Discover our company, approach and service regions.", locale), '/resources': t("Practical knowledge for your next greenhouse project.", locale),
  }
  return <header ref={header} className={`site-header reference-header${pathname === `/${locale}` ? ' home-header' : ''}`}><div className="header-inner">
    <Link href={`/${locale}`} aria-label={c.home} onClick={closeAll}><Brand name={brand} /></Link>
    <nav id="primary-navigation" className={menu ? 'primary-nav open' : 'primary-nav'} aria-label={zh ? '主导航' : t("Main navigation", locale)}>{nav.map(item => {
      const open = expanded === item.path, id = `nav-panel-${item.path.slice(1)}`
      const Icon = item.path === '/solutions' ? Leaf : item.path === '/services' ? Wrench : item.path === '/about' ? Building2 : BookOpen
      return <div className={`nav-item${open ? ' expanded' : ''}`} key={item.path}
        onPointerEnter={e => { if (e.pointerType === 'mouse' && desktopHover()) { cancelClose(); setLanguages(false); setExpanded(item.children ? item.path : null) } }}
        onPointerLeave={e => { if (e.pointerType === 'mouse' && desktopHover()) { cancelClose(); closeTimer.current = setTimeout(() => setExpanded(current => current === item.path ? null : current), 160) } }}
        onFocusCapture={e => { if (desktopHover() && e.target.matches(':focus-visible')) { cancelClose(); setExpanded(item.children ? item.path : null) } }}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { cancelClose(); setExpanded(current => current === item.path ? null : current) } }}>
        <div className="nav-label"><Link href={`/${locale}${item.path}`} className={pathname === `/${locale}${item.path}` || (item.path !== '' && pathname.startsWith(`/${locale}${item.path}/`)) ? 'active' : ''} onClick={closeAll}>{item.label}</Link>{item.children && <button className="submenu-toggle" aria-label={`${zh ? '展开' : t("Toggle ", locale)}${item.label}`} aria-expanded={open} aria-controls={id} onClick={() => { cancelClose(); setLanguages(false); setExpanded(open ? null : item.path) }}><ChevronDown size={13} /></button>}</div>
        {item.children && <div className={`nav-dropdown${item.path === '/products' ? ' product-dropdown' : ''}`} id={id} inert={!open}>
          <div className="dropdown-surface"><div className="dropdown-intro"><span className="dropdown-eyebrow">JINGYANG / {item.label}</span><h2>{item.label}</h2><p>{descriptions[item.path]}</p><Link href={`/${locale}${item.path}`} onClick={closeAll}>{zh ? '查看全部' : t("Explore all", locale)}<ArrowUpRight size={17} /></Link><Leaf className="dropdown-decoration" aria-hidden="true" /></div>
          <div className="dropdown-links">{item.children.map(([label, path], index) => <Link className={pathname === `/${locale}${path}` ? 'current' : ''} href={`/${locale}${path}`} key={path} onClick={closeAll}>
            {item.path === '/products' ? productImages[index] ? <img src={productImages[index]} width="100" height="80" alt="" /> : <span className="dropdown-icon"><Wrench size={22} strokeWidth={1.5} /></span> : <span className="dropdown-icon"><Icon size={20} strokeWidth={1.5} /></span>}
            <span className="dropdown-link-label">{label}</span><ArrowUpRight className="dropdown-link-arrow" size={15} />
          </Link>)}</div></div>
        </div>}
      </div>
    })}</nav>
    <div className="header-actions"><div className="language-menu"><button className="language-button" aria-label={zh ? '切换语言' : t("Change language", locale)} aria-expanded={languages} onClick={() => { cancelClose(); setExpanded(null); setLanguages(!languages) }}><Globe2 size={16} /><span>{localeInfo[locale].short}</span><span className="chevron">⌄</span></button>{languages && <div className="language-options">{locales.map(language => <a href={languagePath(pathname, language)} key={language} lang={localeInfo[language].lang} dir={localeInfo[language].dir} hrefLang={localeInfo[language].lang} onClick={() => { document.cookie = `site-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`; closeAll() }}>{localeInfo[language].name}{locale === language ? ' ✓' : ''}</a>)}</div>}</div>
    <button className="mobile-toggle" aria-label={menu ? t('Close menu', locale) : t('Open menu', locale)} aria-expanded={menu} aria-controls="primary-navigation" onClick={() => { cancelClose(); setMenu(!menu); setExpanded(null); setLanguages(false) }}>{menu ? <X /> : <Menu />}</button></div>
  </div></header>
}

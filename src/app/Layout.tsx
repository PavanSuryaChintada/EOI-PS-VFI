import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, Phone, Search } from 'lucide-react'
import { fmt, LANGS, useStrings } from '../shared/i18n'
import { LANG_NAMES, chrome, common } from '../shared/strings'
import { BrandMark, EmergencyLines, Loading } from '../shared/ui'
import { useSession } from '../state/session'
import { useUi } from '../state/ui'
import { PageErrorBoundary } from './PageErrorBoundary'
import { ReadingOptions } from './ReadingOptions'
import { useUnreadCount } from './useUnreadCount'

type Panel = 'reading' | 'emergency' | null

export function Layout() {
  const t = useStrings(common)
  const c = useStrings(chrome)
  const { pathname } = useLocation()
  const [panel, setPanel] = useState<Panel>(null)
  // The mobile menu belongs to the page it was opened on, so it closes on navigation.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null)
  const menuOpen = menuOpenOn === pathname
  const mainRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // On route change, move focus to main content for screen reader users.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    mainRef.current?.focus()
  }, [pathname])

  const toggle = (p: Exclude<Panel, null>) => setPanel((cur) => (cur === p ? null : p))

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        {t.skipLink}
      </a>
      <div className="site-notice">
        <div className="container">
          <p>
            <strong>{c.noticeStrong}</strong> {c.notice}
          </p>
        </div>
      </div>
      <header className="site-header">
        <div className="container site-header__top">
          <Brand />
          <div className="site-header__tools">
            <div className="utility">
              <LanguageSwitch />
              <button
                type="button"
                className="utility__button"
                aria-expanded={panel === 'reading'}
                aria-controls="reading-panel"
                onClick={() => toggle('reading')}
              >
                <BookOpen aria-hidden size={18} />
                {t.header.readingOptions}
              </button>
              <button
                type="button"
                className="utility__button utility__button--emergency"
                aria-expanded={panel === 'emergency'}
                aria-controls="emergency-panel"
                onClick={() => toggle('emergency')}
              >
                <Phone aria-hidden size={18} />
                {t.header.emergency}
              </button>
            </div>
            <HeaderSearch />
          </div>
        </div>
        {panel === 'reading' && (
          <div className="header-panel" id="reading-panel">
            <div className="container">
              <ReadingOptions onClose={() => setPanel(null)} />
            </div>
          </div>
        )}
        {panel === 'emergency' && (
          <div className="header-panel" id="emergency-panel">
            <div className="container header-panel__inner">
              <EmergencyLines />
            </div>
          </div>
        )}
        <MainNav menuOpen={menuOpen} onToggleMenu={() => setMenuOpenOn(menuOpen ? null : pathname)} />
      </header>
      <main id="main" className="site-main" tabIndex={-1} ref={mainRef}>
        <div className="container">
          {/* Keyed by path so moving to another page clears a previous failure. */}
          <PageErrorBoundary key={pathname} title={c.pageErrorTitle} body={c.pageErrorBody} reload={c.pageErrorReload} home={c.pageErrorHome}>
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </PageErrorBoundary>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

function Brand() {
  const t = useStrings(common)
  const c = useStrings(chrome)
  return (
    <Link to="/" className="brand">
      <BrandMark />
      <span className="brand__text">
        <span className="brand__name">{t.siteName}</span>
        <span className="brand__tagline">{c.tagline}</span>
      </span>
    </Link>
  )
}

function HeaderSearch() {
  const c = useStrings(chrome)
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const query = q.trim()
    navigate(query ? `/info?q=${encodeURIComponent(query)}` : '/info')
  }
  return (
    <form role="search" className="header-search" onSubmit={submit}>
      <label htmlFor="site-search" className="visually-hidden">
        {c.searchLabel}
      </label>
      <input
        id="site-search"
        type="search"
        value={q}
        placeholder={c.searchPlaceholder}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
      />
      <button type="submit" aria-label={c.searchButton}>
        <Search aria-hidden size={20} />
      </button>
    </form>
  )
}

function LanguageSwitch() {
  const t = useStrings(common)
  const lang = useUi((s) => s.lang)
  const setLang = useUi((s) => s.setLang)
  return (
    <div className="lang-switch" role="group" aria-label={t.header.language}>
      {LANGS.map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
          {LANG_NAMES[l]}
        </button>
      ))}
    </div>
  )
}

function MainNav({ menuOpen, onToggleMenu }: { menuOpen: boolean; onToggleMenu: () => void }) {
  const t = useStrings(common)
  const role = useSession((s) => s.role)
  const signedIn = role !== 'guest'
  const unread = useUnreadCount()

  const items: { to: string; label: string; show: boolean; end?: boolean; last?: boolean }[] = [
    { to: '/', label: t.nav.home, show: true, end: true },
    signedIn
      ? { to: '/checklist', label: t.nav.myChecklist, show: true }
      : { to: '/start', label: t.nav.startChecklist, show: true },
    { to: '/info', label: t.nav.information, show: true },
    { to: '/events', label: t.nav.events, show: true },
    { to: '/groups', label: t.nav.groups, show: true },
    { to: '/my-events', label: t.nav.myEvents, show: signedIn },
    { to: '/organiser', label: t.nav.organiser, show: role === 'organiser' },
    { to: '/admin', label: t.nav.admin, show: role === 'admin' || role === 'super_admin' || role === 'content_admin' },
    { to: '/super', label: t.nav.superAdmin, show: role === 'super_admin' },
    {
      to: '/notifications',
      label: unread ? fmt(t.nav.notificationsCount, { count: unread }) : t.nav.notifications,
      show: signedIn,
    },
    signedIn
      ? { to: '/account', label: t.nav.account, show: true, last: true }
      : { to: '/sign-in', label: t.nav.signIn, show: true, last: true },
  ]

  return (
    <nav className="site-nav" aria-label={t.header.mainNav}>
      <div className="container">
        <button
          type="button"
          className="utility__button site-nav__toggle"
          aria-expanded={menuOpen}
          aria-controls="main-nav-list"
          onClick={onToggleMenu}
        >
          {t.header.menu}
        </button>
        <ul className="site-nav__list" id="main-nav-list" data-open={menuOpen}>
          {items
            .filter((i) => i.show)
            .map((i) => (
              <li key={i.to} className={i.last ? 'site-nav__item--end' : undefined}>
                <NavLink to={i.to} end={i.end}>
                  {i.label}
                </NavLink>
              </li>
            ))}
        </ul>
      </div>
    </nav>
  )
}

function SiteFooter() {
  const t = useStrings(common)
  const c = useStrings(chrome)
  const services = [
    { to: '/start', label: t.nav.startChecklist },
    { to: '/info', label: t.nav.information },
    { to: '/events', label: t.nav.events },
    { to: '/groups', label: t.nav.groups },
    { to: '/organiser', label: t.nav.organiser },
  ]
  const help = [
    { to: '/accessibility', label: t.footer.accessibility },
    { to: '/privacy', label: t.footer.privacy },
    { to: '/terms', label: t.footer.terms },
    { to: '/sources-policy', label: t.footer.sources },
    { to: '/contact', label: t.footer.contact },
  ]
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__about">
          <Brand />
          <p>{c.footerAbout}</p>
        </div>
        <nav aria-labelledby="footer-services">
          <h2 className="site-footer__heading" id="footer-services">
            {c.footerServices}
          </h2>
          <ul className="site-footer__links">
            {services.map((l) => (
              <li key={l.to}>
                <Link to={l.to}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-help">
          <h2 className="site-footer__heading" id="footer-help">
            {c.footerHelp}
          </h2>
          <ul className="site-footer__links">
            {help.map((l) => (
              <li key={l.to}>
                <Link to={l.to}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-footer__emergency">
          <h2 className="site-footer__heading">{c.footerEmergency}</h2>
          <ul className="site-footer__links">
            <li>
              <a href="tel:112">{c.call112}</a>
              <br />
              {c.call112Text}
            </li>
            <li>
              <a href="tel:1177">{c.call1177}</a>
              <br />
              {c.call1177Text}
            </li>
          </ul>
        </div>
      </div>
      <div className="site-footer__bottom">
        <div className="container">
          <p className="site-footer__notice">
            <strong>{c.noticeStrong}</strong> {c.notice}
          </p>
          <p>{t.footer.disclaimer}</p>
          <p>
            {c.copyright} · {t.footer.synthetic}
          </p>
        </div>
      </div>
    </footer>
  )
}

import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, CalendarDays, Clock, LockKeyhole, MapPin, Monitor, Phone, ShieldCheck, Stethoscope } from 'lucide-react'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { formatDate, formatDateTime, formatTime } from '../../shared/format'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { DateBlock, LinkButton, LinkTile, SectionHead } from '../../shared/ui'
import { HERO_IMAGE } from '../../shared/media'
import { topic } from '../../shared/topics'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { AccountDeletedNotice } from '../account/AccountDeletedNotice'
import { strings } from './strings'

// Verified on the SCB API on 11 Dec 2026 (ImmiCKM, 2025): Sweden 89 434; India-born 5 021; Västerås 1 246, India-born 104.
const SCB_TABLE = 'https://www.statistikdatabasen.scb.se/pxweb/en/ssd/START__BE__BE0101__BE0101J/ImmiCKM/'


async function loadHome() {
  const now = new Date().toISOString()
  const [areas, items, events, checked] = await Promise.all([
    supabase.from('info_areas').select('id, title, summary').order('sort').then(unwrap),
    supabase.from('info_items').select('area_id').eq('published', true).then(unwrap),
    supabase
      .from('events')
      .select('id, title, starts_at, format, venue, municipality_id, municipalities(name)')
      .eq('status', 'approved')
      .eq('category', 'welcome')
      .gt('starts_at', now)
      .order('starts_at')
      .limit(3)
      .then(unwrap),
    supabase.from('info_sources').select('last_checked').order('last_checked', { ascending: false }).limit(1).then(unwrap),
  ])
  const guides: Record<string, number> = {}
  for (const i of items) guides[i.area_id] = (guides[i.area_id] ?? 0) + 1
  return { areas, guides, events, lastChecked: checked[0]?.last_checked ?? null }
}

export default function HomePage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const loc = useLoc()
  const lang = useUi((s) => s.lang)
  const profile = useSession((s) => s.profile)
  const { data } = useQuery(loadHome, [])
  const hasChecklist = Boolean(profile?.situation && profile.stage)

  useEffect(() => {
    document.title = `${c.siteName} · ${t.title}`
  }, [c.siteName, t.title])

  const next = data?.events[0]
  const nf = new Intl.NumberFormat(lang === 'sv' ? 'sv-SE' : lang === 'hi' ? 'hi-IN' : 'en-GB')

  return (
    <>
      <AccountDeletedNotice />
      <section className="hero" aria-labelledby="home-title">
        <figure className="hero__media">
          <img src={HERO_IMAGE.src} width={HERO_IMAGE.width} height={HERO_IMAGE.height} alt={HERO_IMAGE.alt[lang]} fetchPriority="high" />
          <figcaption>
            <a href={HERO_IMAGE.creditUrl} target="_blank" rel="noopener noreferrer">
              {fmt(t.photoCredit, { credit: HERO_IMAGE.credit })}
            </a>
          </figcaption>
        </figure>
        <span className="hero__edge" aria-hidden />
        <div className="hero__inner">
          <p className="hero__time">
            <Clock aria-hidden size={16} />
            {fmt(t.localTime, { time: formatTime(new Date().toISOString(), lang) })}
          </p>
          <h1 id="home-title">{t.title}</h1>
          <p className="hero__lede">{t.lede}</p>
          <div className="btn-row">
            <LinkButton variant="accent" to={hasChecklist ? '/checklist' : '/start'}>
              {hasChecklist ? t.openChecklist : t.start}
              <ArrowRight aria-hidden size={18} />
            </LinkButton>
            <LinkButton variant="inverse" to="/events">
              {t.browseEvents}
            </LinkButton>
          </div>
        </div>
      </section>

      <ul className="service-strip" aria-label={c.emergency.title}>
        <li className="service-strip__item service-strip__item--alert">
          <span className="service-strip__icon" aria-hidden>
            <Phone size={20} />
          </span>
          <span>
            <span className="service-strip__title">
              <a href="tel:112">{t.stripEmergency}</a>
            </span>
            <span className="service-strip__text">{t.stripEmergencyText}</span>
          </span>
        </li>
        <li className="service-strip__item">
          <span className="service-strip__icon" aria-hidden>
            <Stethoscope size={20} />
          </span>
          <span>
            <span className="service-strip__title">
              <a href="tel:1177">{t.stripHealth}</a>
            </span>
            <span className="service-strip__text">{t.stripHealthText}</span>
          </span>
        </li>
        <li className="service-strip__item">
          <span className="service-strip__icon" aria-hidden>
            <BadgeCheck size={20} />
          </span>
          <span>
            <span className="service-strip__title">{t.stripSources}</span>
            <span className="service-strip__text">{t.stripSourcesText}</span>
          </span>
        </li>
      </ul>

      {(next || data?.lastChecked) && (
        <div className="news-strip">
          <span className="news-strip__label">{t.whatsNew}</span>
          <ul>
            {next && (
              <li>
                <Link to={`/events/${next.id}`}>
                  {fmt(t.nextWelcome, { title: next.title, date: formatDateTime(next.starts_at, lang) })}
                </Link>
              </li>
            )}
            {data?.lastChecked && <li>{fmt(t.lastChecked, { date: formatDate(data.lastChecked, lang) })}</li>}
          </ul>
        </div>
      )}

      <section className="home-section" aria-labelledby="audience-title">
        <h2 id="audience-title">{t.audienceTitle}</h2>
        <ul className="audience-grid">
          <AudienceCard to="/start" title={t.audienceNew} text={t.audienceNewText} />
          <AudienceCard to="/info" title={t.audienceBrowse} text={t.audienceBrowseText} tone="blue" />
          <AudienceCard to="/organiser" title={t.audienceOrganise} text={t.audienceOrganiseText} tone="accent" />
        </ul>
      </section>

      <section className="home-section" aria-labelledby="topics-title">
        <SectionHead id="topics-title" title={t.topicsTitle} link={{ to: '/info', label: t.allInformation }} />
        <p className="home-section__lede">{t.topicsLede}</p>
        <ul className="tile-grid">
          {(data?.areas ?? []).map((a) => (
            <li key={a.id}>
              <LinkTile
                to={`/info/${a.id}`}
                areaId={a.id}
                icon={<AreaIcon id={a.id} />}
                title={loc(a.title)}
                description={loc(a.summary)}
                meta={fmt(t.guides, { count: data?.guides[a.id] ?? 0 })}
              />
            </li>
          ))}
        </ul>
      </section>

      <div className="warm-band">
        <div className="split">
          <section className="home-section" style={{ marginTop: 0 }} aria-labelledby="events-title">
            <SectionHead id="events-title" title={t.eventsTitle} link={{ to: '/events', label: t.allEvents }} />
            {data && data.events.length === 0 && <p>{t.noEvents}</p>}
            <ul className="event-rows">
              {(data?.events ?? []).map((e) => (
                <li key={e.id} className="event-row">
                  <DateBlock iso={e.starts_at} />
                  <div>
                    <p className="event-row__title">
                      <Link to={`/events/${e.id}`}>{e.title}</Link>
                    </p>
                    <p className="event-row__meta">
                      <span>
                        <CalendarDays aria-hidden size={16} />
                        {formatDateTime(e.starts_at, lang)}
                      </span>
                      <span>
                        {e.format === 'online' ? <Monitor aria-hidden size={16} /> : <MapPin aria-hidden size={16} />}
                        {e.format === 'online' ? t.online : [e.venue, e.municipalities?.name].filter(Boolean).join(', ')}
                      </span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="panel" aria-labelledby="how-title" style={{ background: 'var(--color-paper)' }}>
            <h2 id="how-title">{t.howTitle}</h2>
            <ol className="steps">
              <li>
                <span>
                  <strong>{t.how1}</strong>
                  {t.how1Text}
                </span>
              </li>
              <li>
                <span>
                  <strong>{t.how2}</strong>
                  {t.how2Text}
                </span>
              </li>
              <li>
                <span>
                  <strong>{t.how3}</strong>
                  {t.how3Text}
                </span>
              </li>
            </ol>
          </section>
        </div>
      </div>

      <section className="home-section" aria-labelledby="numbers-title">
        <h2 id="numbers-title">{t.numbersTitle}</h2>
        <p className="home-section__lede">{t.numbersLede}</p>
        <ul className="stat-grid">
          <li>
            <span className="stat__value">{nf.format(89434)}</span>
            <span>{t.stat1Text}</span>
          </li>
          <li>
            <span className="stat__value">{nf.format(5021)}</span>
            <span>{t.stat2Text}</span>
          </li>
          <li>
            <span className="stat__value">
              {nf.format(104)} <small>{fmt(t.stat3Of, { total: nf.format(1246) })}</small>
            </span>
            <span>{t.stat3Text}</span>
          </li>
        </ul>
        <p className="text-small text-muted">
          {t.numbersSource}{' '}
          <a href={SCB_TABLE} target="_blank" rel="noopener noreferrer">
            {t.numbersLink}
          </a>
        </p>
      </section>

      <section className="trust-band" aria-labelledby="trust-title" style={{ marginTop: 0 }}>
        <SectionHead id="trust-title" title={t.trustTitle} link={{ to: '/sources-policy', label: t.trustLink }} />
        <ul className="trust-grid">
          <li>
            <ShieldCheck aria-hidden size={28} />
            <span>
              <strong>{t.trustOfficial}</strong>
              {t.trustOfficialText}
            </span>
          </li>
          <li>
            <CalendarDays aria-hidden size={28} />
            <span>
              <strong>{t.trustDated}</strong>
              {t.trustDatedText}
            </span>
          </li>
          <li>
            <LockKeyhole aria-hidden size={28} />
            <span>
              <strong>{t.trustPrivacy}</strong>
              {t.trustPrivacyText}
            </span>
          </li>
        </ul>
      </section>
    </>
  )
}

function AudienceCard({ to, title, text, tone }: { to: string; title: string; text: string; tone?: 'blue' | 'accent' }) {
  return (
    <li>
      <div className={`audience-card${tone ? ` audience-card--${tone}` : ''}`}>
        <Link to={to}>{title}</Link>
        <p>{text}</p>
        <ArrowRight className="audience-card__go" aria-hidden size={22} />
      </div>
    </li>
  )
}

function AreaIcon({ id }: { id: string }) {
  const { Icon } = topic(id)
  return <Icon size={24} />
}

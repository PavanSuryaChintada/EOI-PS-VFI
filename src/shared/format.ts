import type { Lang } from './i18n'

export const TIME_ZONE = 'Europe/Stockholm'
export const TIME_ZONE_LABEL = 'Europe/Stockholm'

const LOCALES: Record<Lang, string> = { en: 'en-GB', sv: 'sv-SE', hi: 'hi-IN' }

const DATE: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric', timeZone: TIME_ZONE }
const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TIME_ZONE }

/** "11 Dec 2026" (en), "11 dec. 2026" (sv), "11 दिस॰ 2026" (hi). Swedish time. */
export function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], DATE).format(new Date(iso))
}

/** 24-hour time in Swedish time, e.g. "18:00". */
export function formatTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], TIME).format(new Date(iso))
}

/** Date and 24-hour time in Swedish time, e.g. "11 Dec 2026, 18:00". */
export function formatDateTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], { ...DATE, ...TIME }).format(new Date(iso))
}

const DAY_MS = 86_400_000

/** Default for app_settings.stale_after_days. */
export const STALE_AFTER_DAYS = 90

/** True when a source was last checked more than `staleAfterDays` days before `now`. */
export function isStale(checkedIso: string, staleAfterDays: number, now: Date = new Date()): boolean {
  return now.getTime() - new Date(checkedIso).getTime() > staleAfterDays * DAY_MS
}

import type { Json } from '../shared/db.types'
import { loc, type Lang } from '../shared/i18n'

/** The oldest last-checked date (ISO date strings sort as text), or null without sources. */
export function oldestCheckedDate(sources: readonly { last_checked: string }[]): string | null {
  return sources.reduce<string | null>((min, s) => (min === null || s.last_checked < min ? s.last_checked : min), null)
}

// Strips Latin accents only (å ä ö é → a a o e). Devanagari vowel signs are not in this range, so Hindi stays intact.
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Items whose title or summary (in `lang`, falling back to English) contains every word of the query. */
export function searchItems<T extends { title: Json; summary: Json }>(items: readonly T[], query: string, lang: Lang): T[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  return items.filter((item) => {
    const text = fold(`${loc(item.title, lang)} ${loc(item.summary, lang)}`)
    return words.every((w) => text.includes(w))
  })
}

/** app_settings.stale_after_days as a number; the default when missing or invalid. */
export function staleDays(value: Json | undefined, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

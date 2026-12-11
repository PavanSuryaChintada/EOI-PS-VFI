import { useCallback } from 'react'
import type { Json } from './db.types'
import { useUi } from '../state/ui'

export type Lang = 'en' | 'sv' | 'hi'
export const LANGS: readonly Lang[] = ['en', 'sv', 'hi']

type StringTree = { [key: string]: string | readonly string[] | StringTree }

/**
 * Declares one feature's strings in all three languages.
 * The shape comes from `en`; TypeScript fails if `sv` or `hi` miss a key (or add one).
 */
export function defineStrings<T extends StringTree>(strings: { en: T; sv: NoInfer<T>; hi: NoInfer<T> }): Record<Lang, T> {
  return strings
}

/** The active language's strings. */
export function useStrings<T>(strings: Record<Lang, T>): T {
  return strings[useUi((s) => s.lang)]
}

/** fmt('{done} of {total}', { done: 4, total: 12 }) → '4 of 12'. Unknown placeholders stay as they are. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match))
}

function pick(value: Json | undefined, lang: Lang): Json | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const own = value[lang]
  const hasOwn = typeof own === 'string' ? own.trim() !== '' : Array.isArray(own) && own.length > 0
  return hasOwn ? own : value.en
}

/** Reads localized DB JSON `{ en, sv?, hi? }`; falls back to `en`, then ''. */
export function loc(value: Json | undefined, lang: Lang): string {
  const v = pick(value, lang)
  return typeof v === 'string' ? v : ''
}

/** Same as loc for list values such as `steps` `{ en: string[], sv?: string[] }`. */
export function locList(value: Json | undefined, lang: Lang): string[] {
  const v = pick(value, lang)
  return Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []
}

/** `loc` bound to the active language. */
export function useLoc(): (value: Json | undefined) => string {
  const lang = useUi((s) => s.lang)
  return useCallback((value: Json | undefined) => loc(value, lang), [lang])
}

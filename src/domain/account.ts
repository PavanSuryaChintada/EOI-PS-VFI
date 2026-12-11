import type { Enums, TablesUpdate } from '../shared/db.types'
import { TIME_ZONE } from '../shared/format'
import { LANGS, type Lang } from '../shared/i18n'

export const DISPLAY_NAME_MAX = 80

/** The Your details form. Empty strings mean "not chosen". */
export type ProfileForm = {
  displayName: string
  situation: Enums<'situation_kind'> | ''
  stage: Enums<'arrival_stage'> | ''
  municipalityId: string
  language: Lang
}

export type ProfileErrors = { displayName?: 'displayNameLong' }

/** Only the columns users may update (column grant in the core migration); never `role`. */
export type ProfilePatch = Pick<TablesUpdate<'profiles'>, 'display_name' | 'situation' | 'stage' | 'municipality_id' | 'language'>

export function validateProfile(form: ProfileForm): ProfileErrors {
  return form.displayName.trim().length > DISPLAY_NAME_MAX ? { displayName: 'displayNameLong' } : {}
}

export function profilePatch(form: ProfileForm): ProfilePatch {
  return {
    display_name: form.displayName.trim() || null,
    situation: form.situation || null,
    stage: form.stage || null,
    municipality_id: form.municipalityId || null,
    language: form.language,
  }
}

export function isLang(value: string): value is Lang {
  return (LANGS as readonly string[]).includes(value)
}

/** True when the typed text is the confirmation word (spaces and letter case ignored; Devanagari normalised). */
export function confirmWordMatches(typed: string, word: string): boolean {
  const norm = (s: string) => s.normalize('NFC').trim().toLocaleUpperCase()
  return typed.trim() !== '' && norm(typed) === norm(word)
}

/** welcome-newbie-my-data-YYYY-MM-DD.json, dated in Swedish time. */
export function exportFileName(now: Date = new Date()): string {
  // sv-SE formats dates as YYYY-MM-DD.
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE }).format(now)
  return `welcome-newbie-my-data-${day}.json`
}

/** Readable JSON for the downloaded file. */
export function serialiseExport(data: unknown): string {
  return `${JSON.stringify(data, null, 2)}\n`
}

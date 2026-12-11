import { describe, expect, it } from 'vitest'
import { confirmWordMatches, exportFileName, isLang, profilePatch, serialiseExport, validateProfile, type ProfileForm } from './account'

const form: ProfileForm = { displayName: '  Asha ', situation: 'family', stage: '', municipalityId: 'vasteras', language: 'sv' }

describe('validateProfile', () => {
  it('accepts an optional display name up to 80 characters', () => {
    expect(validateProfile({ ...form, displayName: '' })).toEqual({})
    expect(validateProfile({ ...form, displayName: 'a'.repeat(80) })).toEqual({})
  })
  it('rejects a longer display name', () => {
    expect(validateProfile({ ...form, displayName: 'a'.repeat(81) })).toEqual({ displayName: 'displayNameLong' })
  })
})

describe('profilePatch', () => {
  it('contains only the columns users may update, with empty choices as null', () => {
    expect(profilePatch(form)).toEqual({
      display_name: 'Asha',
      situation: 'family',
      stage: null,
      municipality_id: 'vasteras',
      language: 'sv',
    })
  })
  it('clears a blank display name', () => {
    expect(profilePatch({ ...form, displayName: '   ' }).display_name).toBeNull()
  })
})

describe('isLang', () => {
  it('knows the three UI languages', () => {
    expect(isLang('hi')).toBe(true)
    expect(isLang('de')).toBe(false)
  })
})

describe('confirmWordMatches', () => {
  it('accepts the word for each language, ignoring spaces and case', () => {
    expect(confirmWordMatches(' delete ', 'DELETE')).toBe(true)
    expect(confirmWordMatches('Radera', 'RADERA')).toBe(true)
    expect(confirmWordMatches('हटाएँ', 'हटाएँ')).toBe(true)
  })
  it('rejects anything else', () => {
    expect(confirmWordMatches('', 'DELETE')).toBe(false)
    expect(confirmWordMatches('DELET', 'DELETE')).toBe(false)
    expect(confirmWordMatches('DELETE', 'RADERA')).toBe(false)
    expect(confirmWordMatches('हटाए', 'हटाएँ')).toBe(false)
  })
})

describe('exportFileName', () => {
  it('uses the Swedish date', () => {
    expect(exportFileName(new Date('2026-12-11T10:00:00Z'))).toBe('welcome-newbie-my-data-2026-12-11.json')
    // 23:30 UTC is already the next day in Stockholm.
    expect(exportFileName(new Date('2026-12-11T23:30:00Z'))).toBe('welcome-newbie-my-data-2026-12-12.json')
  })
})

describe('serialiseExport', () => {
  it('writes indented JSON that parses back', () => {
    const data = { profile: { language: 'en' }, saved_items: [] }
    const text = serialiseExport(data)
    expect(text).toContain('\n  "profile"')
    expect(JSON.parse(text)).toEqual(data)
  })
})

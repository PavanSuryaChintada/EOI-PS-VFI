import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useUi } from '../state/ui'
import { defineStrings, fmt, loc, locList, useLoc, useStrings } from './i18n'

describe('defineStrings', () => {
  it('returns the strings for every language', () => {
    const s = defineStrings({ en: { a: 'A', n: { b: 'B' } }, sv: { a: 'Å', n: { b: 'Bä' } }, hi: { a: 'अ', n: { b: 'ब' } } })
    expect(s.sv.n.b).toBe('Bä')
  })

  it('fails type checking when sv or hi miss a key that en has, or add one', () => {
    defineStrings({
      en: { a: 'A', b: 'B' },
      // @ts-expect-error sv is missing `b`
      sv: { a: 'A' },
      hi: { a: 'A', b: 'B' },
    })
    defineStrings({
      en: { n: { a: 'A' } },
      sv: { n: { a: 'A' } },
      // @ts-expect-error hi is missing nested `n.a`
      hi: { n: {} },
    })
    defineStrings({
      en: { a: 'A' },
      // @ts-expect-error sv has a key en does not have
      sv: { a: 'A', extra: 'X' },
      hi: { a: 'A' },
    })
    expect(true).toBe(true)
  })
})

describe('fmt', () => {
  it('fills placeholders', () => {
    expect(fmt('{done} of {total} tasks done', { done: 4, total: 12 })).toBe('4 of 12 tasks done')
  })
  it('leaves unknown placeholders as they are', () => {
    expect(fmt('{a} and {b}', { a: 1 })).toBe('1 and {b}')
  })
})

describe('loc', () => {
  it('reads the requested language', () => {
    expect(loc({ en: 'Housing', sv: 'Bostad' }, 'sv')).toBe('Bostad')
  })
  it('falls back to en when the language is missing or empty', () => {
    expect(loc({ en: 'Housing' }, 'hi')).toBe('Housing')
    expect(loc({ en: 'Housing', sv: '  ' }, 'sv')).toBe('Housing')
  })
  it('returns an empty string for missing or non-object values', () => {
    expect(loc(null, 'en')).toBe('')
    expect(loc(undefined, 'en')).toBe('')
    expect(loc('plain', 'en')).toBe('')
    expect(loc({ sv: 'Bara svenska' }, 'en')).toBe('')
  })
  it('locList reads string lists with the same fallback', () => {
    expect(locList({ en: ['One', 'Two'], sv: ['Ett', 'Två'] }, 'sv')).toEqual(['Ett', 'Två'])
    expect(locList({ en: ['One'], hi: [] }, 'hi')).toEqual(['One'])
    expect(locList({ en: 'not a list' }, 'en')).toEqual([])
  })
})

describe('useStrings and useLoc', () => {
  it('follow the active language', () => {
    const s = defineStrings({ en: { hi: 'Hello' }, sv: { hi: 'Hej' }, hi: { hi: 'नमस्ते' } })
    const { result } = renderHook(() => ({ t: useStrings(s), l: useLoc() }))
    expect(result.current.t.hi).toBe('Hello')
    act(() => useUi.getState().setLang('sv'))
    expect(result.current.t.hi).toBe('Hej')
    expect(result.current.l({ en: 'Events', sv: 'Evenemang' })).toBe('Evenemang')
    act(() => useUi.getState().setLang('en'))
  })
})

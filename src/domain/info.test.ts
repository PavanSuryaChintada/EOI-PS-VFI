import { describe, expect, it } from 'vitest'
import { oldestCheckedDate, searchItems, staleDays } from './info'

describe('oldestCheckedDate', () => {
  it('returns the oldest date, or null without sources', () => {
    expect(oldestCheckedDate([{ last_checked: '2026-12-01' }, { last_checked: '2026-08-15' }, { last_checked: '2026-11-30' }])).toBe('2026-08-15')
    expect(oldestCheckedDate([])).toBeNull()
  })
})

describe('searchItems', () => {
  const items = [
    { id: 1, title: { en: 'Open a bank account', sv: 'Öppna ett bankkonto' }, summary: { en: 'BankID and payments' } },
    { id: 2, title: { en: 'Preschool in Västerås', sv: 'Förskola i Västerås' }, summary: { en: 'Apply through the municipality' } },
    { id: 3, title: { en: 'Healthcare', hi: 'स्वास्थ्य सेवा' }, summary: { en: 'Call 1177 for advice' } },
  ]
  const ids = (r: { id: number }[]) => r.map((i) => i.id)

  it('matches title or summary, case-insensitive, all words', () => {
    expect(ids(searchItems(items, 'BANK', 'en'))).toEqual([1])
    expect(ids(searchItems(items, 'apply municipality', 'en'))).toEqual([2])
    expect(ids(searchItems(items, 'apply bank', 'en'))).toEqual([])
  })

  it('ignores Swedish accents in both directions', () => {
    expect(ids(searchItems(items, 'vasteras', 'en'))).toEqual([2])
    expect(ids(searchItems(items, 'oppna', 'sv'))).toEqual([1])
    expect(ids(searchItems(items, 'förskola', 'sv'))).toEqual([2])
  })

  it('searches the active language with English fallback, and keeps Hindi intact', () => {
    expect(ids(searchItems(items, 'स्वास्थ्य', 'hi'))).toEqual([3])
    expect(ids(searchItems(items, '1177', 'hi'))).toEqual([3])
  })

  it('returns nothing for an empty query', () => {
    expect(searchItems(items, '   ', 'en')).toEqual([])
  })
})

describe('staleDays', () => {
  it('reads the setting or falls back', () => {
    expect(staleDays(120, 90)).toBe(120)
    expect(staleDays(null, 90)).toBe(90)
    expect(staleDays(undefined, 90)).toBe(90)
  })
})

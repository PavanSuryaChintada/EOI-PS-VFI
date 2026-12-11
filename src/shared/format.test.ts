import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, formatTime, isStale, TIME_ZONE_LABEL } from './format'

// 17:00 UTC in winter = 18:00 in Stockholm (CET, UTC+1)
const WINTER = '2026-12-11T17:00:00Z'
// 16:30 UTC in summer = 18:30 in Stockholm (CEST, UTC+2)
const SUMMER = '2026-06-15T16:30:00Z'

describe('formatDate', () => {
  it('uses the agreed format per language', () => {
    expect(formatDate(WINTER, 'en')).toBe('11 Dec 2026')
    expect(formatDate(WINTER, 'sv')).toBe('11 dec. 2026')
    expect(formatDate(WINTER, 'hi')).toMatch(/^11 \S+ 2026$/)
  })
  it('uses the Stockholm calendar day, not UTC', () => {
    // 23:30 UTC on 11 Dec is already 12 Dec in Stockholm
    expect(formatDate('2026-12-11T23:30:00Z', 'en')).toBe('12 Dec 2026')
  })
  it('formats date-only values (last_checked)', () => {
    expect(formatDate('2026-12-11', 'en')).toBe('11 Dec 2026')
  })
})

describe('formatTime', () => {
  it('is 24-hour Stockholm time in winter and summer', () => {
    expect(formatTime(WINTER, 'en')).toBe('18:00')
    expect(formatTime(SUMMER, 'sv')).toBe('18:30')
    expect(formatTime(SUMMER, 'hi')).toBe('18:30')
  })
})

describe('formatDateTime', () => {
  it('combines date and 24-hour time', () => {
    expect(formatDateTime(WINTER, 'en')).toBe('11 Dec 2026, 18:00')
    expect(formatDateTime(WINTER, 'sv')).toContain('11 dec. 2026')
    expect(formatDateTime(WINTER, 'sv')).toContain('18:00')
  })
  it('exposes the zone label', () => {
    expect(TIME_ZONE_LABEL).toBe('Europe/Stockholm')
  })
})

describe('isStale', () => {
  const now = new Date('2026-12-11T12:00:00Z')
  it('is false within the threshold and true after it', () => {
    expect(isStale('2026-10-01', 90, now)).toBe(false)
    expect(isStale('2026-09-01', 90, now)).toBe(true)
  })
})

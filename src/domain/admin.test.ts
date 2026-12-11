import { describe, expect, it } from 'vitest'
import {
  auditChanges,
  formatNumber,
  labelOf,
  isHttpsUrl,
  oldestDate,
  parseSetting,
  percent,
  readMetrics,
  todayInSweden,
  toLocalized,
  toSteps,
  validateInfoItem,
  keyCounts,
  numAt,
  recordAt,
  listAt,
  shortDay,
  invitationStatus,
  mailtoLink,
} from './admin'

describe('readMetrics', () => {
  it('keeps numbers, parses numeric strings and turns missing or bad values into null', () => {
    const m = readMetrics({ users: 7, avg_rating: '4.50', median_minutes_to_first_task: null, tasks_completed: 'x' })
    expect(m.users).toBe(7)
    expect(m.avg_rating).toBe(4.5)
    expect(m.median_minutes_to_first_task).toBeNull()
    expect(m.tasks_completed).toBeNull()
    expect(m.reports_open).toBeNull()
  })

  it('handles a null or non-object response', () => {
    expect(readMetrics(null).users).toBeNull()
    expect(readMetrics([1, 2]).users).toBeNull()
  })
})

describe('percent', () => {
  it('rounds to whole numbers and is null without a base', () => {
    expect(percent(2, 2)).toBe(100)
    expect(percent(2, 3)).toBe(67)
    expect(percent(0, 0)).toBeNull()
    expect(percent(null, 4)).toBeNull()
    expect(percent(1, null)).toBeNull()
  })
})

describe('formatNumber and labelOf', () => {
  it('uses the locale decimal separator', () => {
    expect(formatNumber(4.5, 'en')).toBe('4.5')
    expect(formatNumber(4.5, 'sv')).toBe('4,5')
  })

  it('translates known keys and keeps unknown ones', () => {
    expect(labelOf({ family: 'Family with children' }, 'family')).toBe('Family with children')
    expect(labelOf({ family: 'Family with children' }, 'robot')).toBe('robot')
  })
})

describe('auditChanges', () => {
  it('lists changed columns from an update', () => {
    expect(auditChanges({ status: { from: 'pending', to: 'approved' }, review_note: { from: null, to: 'Looks good' } })).toEqual([
      { field: 'status', from: 'pending', to: 'approved' },
      { field: 'review_note', from: null, to: 'Looks good' },
    ])
  })

  it('lists the new row of an insert and the old row of a delete, without timestamps or empty values', () => {
    expect(auditChanges({ new: { id: 'a', title: 'Banking', published: true, sort: 0, created_at: 'x', municipality_id: null } })).toEqual([
      { field: 'id', from: null, to: 'a' },
      { field: 'title', from: null, to: 'Banking' },
      { field: 'published', from: null, to: 'true' },
      { field: 'sort', from: null, to: '0' },
    ])
    expect(auditChanges({ old: { key: 'stale_after_days', value: 90 } })).toEqual([
      { field: 'key', from: 'stale_after_days', to: null },
      { field: 'value', from: '90', to: null },
    ])
  })

  it('renders objects as JSON and copes with empty or odd details', () => {
    expect(auditChanges({ title: { from: { en: 'A' }, to: { en: 'B' } } })).toEqual([
      { field: 'title', from: '{"en":"A"}', to: '{"en":"B"}' },
    ])
    expect(auditChanges({})).toEqual([])
    expect(auditChanges(null)).toEqual([])
    expect(auditChanges('text')).toEqual([])
  })
})

describe('validateInfoItem', () => {
  const blank = { en: '', sv: '', hi: '' }
  it('requires area, a valid slug and English title and summary', () => {
    expect(validateInfoItem({ areaId: '', slug: 'Bad Slug', title: blank, summary: blank })).toEqual({
      area: 'areaRequired',
      slug: 'slugInvalid',
      title: 'titleRequired',
      summary: 'summaryRequired',
    })
  })

  it('accepts a complete draft without Swedish or Hindi', () => {
    expect(
      validateInfoItem({ areaId: 'banking', slug: 'open-a-bank-account', title: { ...blank, en: 'Open a bank account' }, summary: { ...blank, en: 'How.' } }),
    ).toEqual({})
  })
})

describe('content helpers', () => {
  it('accepts only https URLs with a host', () => {
    expect(isHttpsUrl('https://www.skatteverket.se/')).toBe(true)
    expect(isHttpsUrl('http://www.skatteverket.se/')).toBe(false)
    expect(isHttpsUrl('https://localhost')).toBe(false)
    expect(isHttpsUrl('not a url')).toBe(false)
  })

  it('drops empty languages and splits steps by line', () => {
    expect(toLocalized({ en: ' Title ', sv: '', hi: 'शीर्षक' })).toEqual({ en: 'Title', hi: 'शीर्षक' })
    expect(toSteps({ en: 'One\n\n Two \r\nThree', sv: '', hi: '' })).toEqual({ en: ['One', 'Two', 'Three'] })
  })

  it('gives the Swedish date, which can differ from UTC', () => {
    expect(todayInSweden(new Date('2026-12-10T23:30:00Z'))).toBe('2026-12-11')
  })

  it('finds the oldest date', () => {
    expect(oldestDate(['2026-10-01', '2026-08-15', '2026-12-01'])).toBe('2026-08-15')
    expect(oldestDate([])).toBeNull()
  })
})

describe('parseSetting', () => {
  it('accepts whole numbers inside the range only', () => {
    expect(parseSetting('stale_after_days', '90')).toBe(90)
    expect(parseSetting('stale_after_days', '0')).toBeNull()
    expect(parseSetting('stale_after_days', '366')).toBeNull()
    expect(parseSetting('reminder_lead_hours', '168')).toBe(168)
    expect(parseSetting('reminder_lead_hours', '2.5')).toBeNull()
    expect(parseSetting('reminder_lead_hours', '')).toBeNull()
  })
})

describe('analytics JSON readers', () => {
  const json = { roles: [{ key: 'user', count: 3 }, { key: 'admin', count: '1' }, 'bad'], funnel: { users: 5 } }
  it('reads lists, records and numbers defensively', () => {
    expect(keyCounts(json, 'roles')).toEqual([
      { key: 'user', value: 3 },
      { key: 'admin', value: 1 },
    ])
    expect(numAt(recordAt(json, 'funnel'), 'users')).toBe(5)
    expect(numAt(recordAt(json, 'missing'), 'users')).toBe(0)
    expect(listAt(null, 'roles')).toEqual([])
  })

  it('formats week labels as day and month', () => {
    expect(shortDay('2026-12-01', 'en')).toBe('1 Dec')
    expect(shortDay('2026-12-01', 'sv')).toBe('1 dec')
  })
})

describe('invitations', () => {
  const now = new Date('2026-12-11T12:00:00Z')
  const base = { accepted_at: null, revoked_at: null, expires_at: '2026-12-25T12:00:00Z' }
  it('derives the status, revoked first', () => {
    expect(invitationStatus(base, now)).toBe('open')
    expect(invitationStatus({ ...base, expires_at: '2026-12-01T00:00:00Z' }, now)).toBe('expired')
    expect(invitationStatus({ ...base, accepted_at: '2026-12-10T00:00:00Z' }, now)).toBe('accepted')
    expect(invitationStatus({ ...base, accepted_at: 'x', revoked_at: 'y' }, now)).toBe('revoked')
  })

  it('encodes the email draft', () => {
    expect(mailtoLink('a@b.se', 'Hej & välkommen', 'Line 1\nhttps://x/invite/1')).toBe(
      'mailto:a%40b.se?subject=Hej%20%26%20v%C3%A4lkommen&body=Line%201%0Ahttps%3A%2F%2Fx%2Finvite%2F1',
    )
  })
})

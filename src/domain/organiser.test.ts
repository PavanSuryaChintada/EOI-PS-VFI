import { describe, expect, it } from 'vitest'
import { actionErrorKey, cleanPollOptions, organiserDashboard, percent, pollShares, statusBadgeKind, trendRows, validateApplication } from './organiser'

const stat = (patch: object) => ({
  event_id: 'e',
  title: 'T',
  starts_at: '2026-12-10T17:00:00Z',
  status: 'approved' as const,
  capacity: 40,
  registered: 2,
  checked_in: 1,
  feedback_count: 1,
  avg_rating: 5,
  ...patch,
})

describe('statusBadgeKind', () => {
  it('maps every event status to a badge style', () => {
    expect(statusBadgeKind('approved')).toBe('verified')
    expect(statusBadgeKind('pending')).toBe('pending')
    expect(statusBadgeKind('rejected')).toBe('stale')
    expect(statusBadgeKind('draft')).toBe('neutral')
    expect(statusBadgeKind('cancelled')).toBe('neutral')
  })
})

describe('trendRows', () => {
  it('keeps published events in date order and handles missing ratings', () => {
    const rows = trendRows([
      stat({ event_id: 'b', starts_at: '2026-12-20T17:00:00Z', avg_rating: null, feedback_count: 0 }),
      stat({ event_id: 'a' }),
      stat({ event_id: 'd', status: 'draft' }),
    ])
    expect(rows.map((r) => r.eventId)).toEqual(['a', 'b'])
    expect(rows[1]?.avgRating).toBeNull()
  })
})

describe('organiserDashboard', () => {
  it('splits at now and computes attendance and a response-weighted rating', () => {
    const rows = trendRows([
      stat({ event_id: 'past1', starts_at: '2026-12-01T17:00:00Z', registered: 4, checked_in: 3, feedback_count: 2, avg_rating: 4 }),
      stat({ event_id: 'past2', starts_at: '2026-12-05T17:00:00Z', registered: 4, checked_in: 1, feedback_count: 1, avg_rating: 5 }),
      stat({ event_id: 'next', starts_at: '2026-12-20T17:00:00Z', registered: 10, checked_in: 0, feedback_count: 0, avg_rating: null }),
    ])
    const d = organiserDashboard(rows, new Date('2026-12-11T10:00:00Z'))
    expect(d.upcoming.map((r) => r.eventId)).toEqual(['next'])
    expect(d.past.map((r) => r.eventId)).toEqual(['past1', 'past2'])
    expect(d.kpis).toEqual({ upcomingEvents: 1, registrations: 18, attendancePct: 50, avgRating: 4.33, responses: 3 })
  })
  it('has no rate or rating before there is data', () => {
    expect(organiserDashboard([], new Date()).kpis).toEqual({ upcomingEvents: 0, registrations: 0, attendancePct: null, avgRating: null, responses: 0 })
  })
})

describe('percent and pollShares', () => {
  it('rounds and never divides by zero', () => {
    expect(percent(1, 3)).toBe(33)
    expect(percent(0, 0)).toBe(0)
    expect(
      pollShares([
        { option_id: 'x', label: 'X', votes: 1 },
        { option_id: 'y', label: 'Y', votes: 3 },
      ]),
    ).toEqual({ total: 4, options: [expect.objectContaining({ pct: 25 }), expect.objectContaining({ pct: 75 })] })
  })
  it('needs 2 to 6 non-empty poll options', () => {
    expect(cleanPollOptions([' A ', '', 'B'])).toEqual(['A', 'B'])
    expect(cleanPollOptions(['A', ' '])).toBeNull()
    expect(cleanPollOptions(['1', '2', '3', '4', '5', '6', '7'])).toBeNull()
  })
})

describe('validateApplication', () => {
  it('requires name, kind and description, and an https website if given', () => {
    expect(validateApplication({ name: '', kind: '', website: 'http://x.se', description: ' ' })).toEqual({
      name: 'nameRequired',
      kind: 'kindRequired',
      website: 'httpsUrl',
      description: 'descriptionRequired',
    })
    expect(validateApplication({ name: 'Club', kind: 'community', website: '', description: 'We meet.' })).toEqual({})
  })
})

describe('actionErrorKey', () => {
  it('translates RPC messages and Postgres codes', () => {
    expect(actionErrorKey({ code: 'P0001', message: 'forbidden' })).toBe('permission')
    expect(actionErrorKey({ code: '42501', message: 'new row violates row-level security policy' })).toBe('permission')
    expect(actionErrorKey({ code: 'P0001', message: 'not_registered' })).toBe('notRegistered')
    expect(actionErrorKey({ code: 'PGRST116', message: 'no rows' })).toBe('notFound')
    expect(actionErrorKey({ code: '23505', message: 'duplicate key' })).toBe('duplicate')
    expect(actionErrorKey({ message: 'TypeError: Failed to fetch' })).toBe('network')
    expect(actionErrorKey({ message: 'boom' })).toBe('generic')
  })
})

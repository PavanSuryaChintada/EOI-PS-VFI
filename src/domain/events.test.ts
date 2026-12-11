import { describe, expect, it } from 'vitest'
import { availability, errorKey, feedbackOpen, hasStarted, isLive, isPast, parseAgenda, reminderLeadHours, seatsLeft } from './events'

const event = { starts_at: '2026-12-14T16:30:00Z', ends_at: '2026-12-14T18:30:00Z' }
const at = (iso: string) => new Date(iso)

describe('seats', () => {
  it('counts seats left and never goes below zero', () => {
    expect(seatsLeft({ capacity: 40, registered_count: 2 })).toBe(38)
    expect(seatsLeft({ capacity: 2, registered_count: 3 })).toBe(0)
  })

  it('reports full, few and open', () => {
    expect(availability({ capacity: 2, registered_count: 2 })).toBe('full')
    expect(availability({ capacity: 40, registered_count: 35 })).toBe('few')
    expect(availability({ capacity: 40, registered_count: 34 })).toBe('open')
  })
})

describe('timing', () => {
  it('is live from 2 hours before the start until the end', () => {
    expect(isLive(event, at('2026-12-14T14:29:00Z'))).toBe(false)
    expect(isLive(event, at('2026-12-14T14:30:00Z'))).toBe(true)
    expect(isLive(event, at('2026-12-14T18:30:00Z'))).toBe(true)
    expect(isLive(event, at('2026-12-14T18:31:00Z'))).toBe(false)
  })

  it('is past only after the end', () => {
    expect(isPast(event, at('2026-12-14T18:30:00Z'))).toBe(false)
    expect(isPast(event, at('2026-12-14T18:30:01Z'))).toBe(true)
    expect(hasStarted(event, at('2026-12-14T16:30:00Z'))).toBe(true)
  })

  it('opens feedback to registered people after the end', () => {
    expect(feedbackOpen(event, true, at('2026-12-15T10:00:00Z'))).toBe(true)
    expect(feedbackOpen(event, false, at('2026-12-15T10:00:00Z'))).toBe(false)
    expect(feedbackOpen(event, true, at('2026-12-14T17:00:00Z'))).toBe(false)
  })

  it('measures the reminder lead time in hours', () => {
    expect(reminderLeadHours(event, '2026-12-13T16:30:00Z')).toBe(24)
  })
})

describe('parseAgenda', () => {
  it('keeps only time/title string pairs', () => {
    expect(parseAgenda([{ time: '17:30', title: 'Welcome' }, { time: 1 }, null, 'x'])).toEqual([{ time: '17:30', title: 'Welcome' }])
    expect(parseAgenda({})).toEqual([])
  })
})

describe('errorKey', () => {
  it('maps SQL error messages, unique violations and unknown errors', () => {
    expect(errorKey({ message: 'event_full', code: 'P0001' })).toBe('event_full')
    expect(errorKey({ message: 'wrong_code' })).toBe('wrong_code')
    expect(errorKey({ message: 'duplicate key value', code: '23505' })).toBe('duplicate')
    expect(errorKey({ message: 'Failed to fetch' })).toBe('generic')
    expect(errorKey(null)).toBe('generic')
  })
})

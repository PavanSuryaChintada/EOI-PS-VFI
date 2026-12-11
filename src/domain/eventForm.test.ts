import { describe, expect, it } from 'vitest'
import type { Tables } from '../shared/db.types'
import {
  EMPTY_EVENT_FORM,
  fromEvent,
  isHttpsUrl,
  isoToStockholm,
  moveRow,
  normaliseTime,
  saveStatus,
  stockholmToIso,
  toEventPayload,
  validateEventForm,
  type EventFormValues,
} from './eventForm'

const now = new Date('2026-12-11T10:00:00Z')
const valid: EventFormValues = {
  ...EMPTY_EVENT_FORM,
  title: 'Welcome evening',
  summary: 'Meet other newcomers.',
  category: 'welcome',
  municipalityId: 'vasteras',
  venue: 'Newcomer Hub',
  startDate: '2027-01-01',
  startTime: '18:00',
  endDate: '2027-01-01',
  endTime: '20:00',
  capacity: '40',
}
const check = (patch: Partial<EventFormValues>, opts: { isNew?: boolean; registeredCount?: number } = {}) =>
  validateEventForm({ ...valid, ...patch }, { isNew: opts.isNew ?? true, now, registeredCount: opts.registeredCount })

describe('Stockholm time', () => {
  it('uses +01:00 in winter (1 Jan)', () => {
    expect(stockholmToIso('2027-01-01', '18:00')).toBe('2027-01-01T17:00:00.000Z')
  })
  it('uses +02:00 in summer (1 Jul)', () => {
    expect(stockholmToIso('2027-07-01', '18:00')).toBe('2027-07-01T16:00:00.000Z')
  })
  it('handles the days daylight saving starts and ends', () => {
    expect(stockholmToIso('2027-03-28', '12:00')).toBe('2027-03-28T10:00:00.000Z')
    expect(stockholmToIso('2027-10-31', '12:00')).toBe('2027-10-31T11:00:00.000Z')
  })
  it('round-trips to the form fields', () => {
    expect(isoToStockholm('2027-07-01T16:00:00.000Z')).toEqual({ date: '2027-07-01', time: '18:00' })
    expect(isoToStockholm('2027-01-01T17:00:00.000Z')).toEqual({ date: '2027-01-01', time: '18:00' })
  })
  it('accepts 24-hour times with a colon or a dot, and rejects the rest', () => {
    expect(normaliseTime('9.30')).toBe('09:30')
    expect(normaliseTime('23:59')).toBe('23:59')
    expect(normaliseTime('24:00')).toBeNull()
    expect(normaliseTime('6 pm')).toBeNull()
    expect(stockholmToIso('', '18:00')).toBeNull()
  })
})

describe('validateEventForm', () => {
  it('accepts a complete event', () => {
    expect(check({})).toEqual({})
  })
  it('requires the core fields', () => {
    const e = validateEventForm({ ...EMPTY_EVENT_FORM, languages: [] }, { isNew: true, now })
    expect(e).toMatchObject({
      title: 'titleRequired',
      summary: 'summaryRequired',
      category: 'categoryRequired',
      municipalityId: 'municipalityRequired',
      venue: 'venueRequired',
      startDate: 'dateRequired',
      startTime: 'timeInvalid',
      capacity: 'capacityInvalid',
      languages: 'languagesRequired',
    })
    expect(check({ title: 'Hi' }).title).toBe('titleShort')
  })
  it('needs the end after the start', () => {
    expect(check({ endTime: '18:00' }).endDate).toBe('endBeforeStart')
  })
  it('needs a future start for new events only', () => {
    const past = { startDate: '2026-12-01', endDate: '2026-12-01' }
    expect(check(past).startDate).toBe('startInPast')
    expect(check(past, { isNew: false }).startDate).toBeUndefined()
  })
  it('needs a municipality and venue unless the event is online, and an https link when online', () => {
    const online = { format: 'online' as const, municipalityId: '', venue: '' }
    expect(check(online)).toEqual({ onlineUrl: 'onlineUrlRequired' })
    expect(check({ ...online, onlineUrl: 'http://example.com' }).onlineUrl).toBe('httpsUrl')
    expect(check({ ...online, onlineUrl: 'https://example.com/meet' })).toEqual({})
    expect(check({ externalTicketUrl: 'example.com' }).externalTicketUrl).toBe('httpsUrl')
  })
  it('checks capacity, including seats already taken when editing', () => {
    expect(check({ capacity: '0' }).capacity).toBe('capacityInvalid')
    expect(check({ capacity: '2.5' }).capacity).toBe('capacityInvalid')
    expect(check({ capacity: '5' }, { isNew: false, registeredCount: 6 }).capacity).toBe('capacityBelowRegistered')
    expect(check({ capacity: '6' }, { isNew: false, registeredCount: 6 }).capacity).toBeUndefined()
  })
})

describe('isHttpsUrl', () => {
  it('accepts https links only', () => {
    expect(isHttpsUrl('https://example.com')).toBe(true)
    expect(isHttpsUrl('http://example.com')).toBe(false)
    expect(isHttpsUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpsUrl('https://localhost')).toBe(false)
  })
})

describe('saveStatus', () => {
  it('submits as pending, drafts as draft, and edited approved events always go back to review', () => {
    expect(saveStatus(null, 'submit')).toBe('pending')
    expect(saveStatus(null, 'draft')).toBe('draft')
    expect(saveStatus('rejected', 'draft')).toBe('draft')
    expect(saveStatus('approved', 'draft')).toBe('pending')
  })
})

describe('toEventPayload', () => {
  it('converts times to UTC, trims text and drops empty agenda rows', () => {
    const p = toEventPayload(
      { ...valid, title: '  Welcome evening ', agenda: [{ time: '18:00', title: ' Welcome ' }, { time: '', title: ' ' }], priceNote: '' },
      'pending',
    )
    expect(p).toMatchObject({
      title: 'Welcome evening',
      starts_at: '2027-01-01T17:00:00.000Z',
      ends_at: '2027-01-01T19:00:00.000Z',
      agenda: [{ time: '18:00', title: 'Welcome' }],
      capacity: 40,
      price_note: null,
      online_url: null,
      status: 'pending',
    })
  })
  it('clears place fields for online events', () => {
    const p = toEventPayload({ ...valid, format: 'online', onlineUrl: 'https://example.com/meet' }, 'draft')
    expect(p).toMatchObject({ municipality_id: null, venue: null, address: null, online_url: 'https://example.com/meet', status: 'draft' })
  })
  it('round-trips an existing row through the form', () => {
    const row = { ...toEventPayload(valid, 'pending'), id: 'e1', organiser_id: 'o1' } as unknown as Tables<'events'>
    expect(fromEvent(row)).toMatchObject({ startDate: '2027-01-01', startTime: '18:00', endTime: '20:00', capacity: '40', venue: 'Newcomer Hub' })
  })
})

describe('moveRow', () => {
  it('swaps neighbours and ignores moves past the ends', () => {
    expect(moveRow(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
    expect(moveRow(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c'])
    expect(moveRow(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c'])
  })
})

import { describe, expect, it } from 'vitest'
import { buildIcs, escapeText, foldLine, icsDate, icsFileName } from './ics'

const octets = (s: string) => new TextEncoder().encode(s).length

describe('ics', () => {
  it('formats UTC date-times', () => {
    expect(icsDate('2026-12-14T17:30:00+01:00')).toBe('20261214T163000Z')
  })

  it('escapes text values', () => {
    expect(escapeText('Fika, games; and a back\\slash\nNew line')).toBe('Fika\\, games\\; and a back\\\\slash\\nNew line')
  })

  it('folds long lines at 75 octets without splitting characters', () => {
    const line = `SUMMARY:${'Västerås '.repeat(20)}`
    const parts = foldLine(line).split('\r\n')
    expect(parts.length).toBeGreaterThan(1)
    for (const p of parts) expect(octets(p)).toBeLessThanOrEqual(75)
    expect(parts.slice(1).every((p) => p.startsWith(' '))).toBe(true)
    expect(parts.map((p, i) => (i === 0 ? p : p.slice(1))).join('')).toBe(line)
  })

  it('builds a calendar with CRLF endings, a stable UID and UTC times', () => {
    const ics = buildIcs(
      {
        id: '0e000000-0000-4000-8000-000000000001',
        title: 'Welcome to Västerås: orientation, fika',
        startsAt: '2026-12-14T16:30:00Z',
        endsAt: '2026-12-14T18:30:00Z',
        location: 'Newcomer Hub, Västerås',
        url: 'https://example.com/events/1',
      },
      new Date('2026-12-11T12:00:00Z'),
    )
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
    expect(ics).toContain('UID:0e000000-0000-4000-8000-000000000001@welcome-newbie\r\n')
    expect(ics).toContain('DTSTAMP:20261211T120000Z\r\n')
    expect(ics).toContain('DTSTART:20261214T163000Z\r\nDTEND:20261214T183000Z\r\n')
    expect(ics).toContain('SUMMARY:Welcome to Västerås: orientation\\, fika\r\n')
    expect(ics).toContain('LOCATION:Newcomer Hub\\, Västerås\r\n')
    expect(ics).not.toContain('DESCRIPTION')
  })

  it('makes a safe file name', () => {
    expect(icsFileName('Welcome to Västerås: newcomer orientation')).toBe('welcome-to-vasteras-newcomer-orientation.ics')
    expect(icsFileName('कार्यक्रम')).toBe('event.ics')
  })
})

import { describe, expect, it } from 'vitest'
import {
  activeFilterCount,
  applyFilters,
  EMPTY_FILTERS,
  type FilterableQuery,
  pageCount,
  pageRange,
  parsePage,
  withPage,
  parseFilters,
  serializeFilters,
  stockholmDayStart,
} from './eventFilters'

/** Records every builder call so tests can assert the query. */
class Recorder implements FilterableQuery<Recorder> {
  calls: [string, ...unknown[]][] = []
  private add(...call: [string, ...unknown[]]) {
    this.calls.push(call)
    return this
  }
  eq(c: string, v: string | boolean) {
    return this.add('eq', c, v)
  }
  neq(c: string, v: string) {
    return this.add('neq', c, v)
  }
  gte(c: string, v: string) {
    return this.add('gte', c, v)
  }
  lt(c: string, v: string) {
    return this.add('lt', c, v)
  }
  contains(c: string, v: string[]) {
    return this.add('contains', c, v)
  }
  or(f: string) {
    return this.add('or', f)
  }
}

const now = new Date('2026-12-11T12:00:00Z')

describe('parseFilters / serializeFilters', () => {
  it('round-trips every filter', () => {
    const qs = 'city=vasteras&from=2026-12-14&to=2026-12-20&category=welcome&lang=sv&format=hybrid&for=family&stepfree=1&past=1'
    const f = parseFilters(new URLSearchParams(qs))
    expect(f).toEqual({
      city: 'vasteras',
      from: '2026-12-14',
      to: '2026-12-20',
      category: 'welcome',
      language: 'sv',
      format: 'hybrid',
      audience: 'family',
      stepFree: true,
      includePast: true,
    })
    expect(serializeFilters(f).toString()).toBe(qs)
    expect(activeFilterCount(f)).toBe(9)
  })

  it('ignores unknown and malformed values', () => {
    const f = parseFilters(new URLSearchParams('city=Bad%20City;drop&from=14-12-2026&category=party&lang=fr&format=x&for=king&stepfree=yes'))
    expect(f).toEqual(EMPTY_FILTERS)
    expect(serializeFilters(f).toString()).toBe('')
    expect(activeFilterCount(f)).toBe(0)
  })
})

describe('stockholmDayStart', () => {
  it('uses the Swedish offset in winter and summer', () => {
    expect(stockholmDayStart('2026-12-14')).toBe('2026-12-13T23:00:00.000Z')
    expect(stockholmDayStart('2026-07-01')).toBe('2026-06-30T22:00:00.000Z')
    expect(stockholmDayStart('2026-12-31', 1)).toBe('2026-12-31T23:00:00.000Z')
  })
})

describe('applyFilters', () => {
  it('defaults to approved, upcoming events', () => {
    const q = applyFilters(new Recorder(), EMPTY_FILTERS, now)
    expect(q.calls).toEqual([
      ['eq', 'status', 'approved'],
      ['gte', 'ends_at', now.toISOString()],
    ])
  })

  it('combines city, dates, language, format, audience and step-free access', () => {
    const q = applyFilters(
      new Recorder(),
      { ...EMPTY_FILTERS, city: 'vasteras', from: '2026-12-14', to: '2026-12-14', language: 'hi', format: 'on_site', audience: 'family', stepFree: true },
      now,
    )
    expect(q.calls).toEqual([
      ['eq', 'status', 'approved'],
      ['gte', 'ends_at', now.toISOString()],
      ['eq', 'municipality_id', 'vasteras'],
      ['gte', 'starts_at', '2026-12-13T23:00:00.000Z'],
      ['lt', 'starts_at', '2026-12-14T23:00:00.000Z'],
      ['contains', 'languages', ['hi']],
      ['eq', 'format', 'on_site'],
      ['or', 'audience.eq.{},audience.cs.{family}'],
      ['eq', 'step_free', true],
    ])
  })

  it('treats "Online" as any event you can join online, and can include past events', () => {
    const q = applyFilters(new Recorder(), { ...EMPTY_FILTERS, city: 'online', category: 'career', includePast: true }, now)
    expect(q.calls).toEqual([
      ['eq', 'status', 'approved'],
      ['neq', 'format', 'on_site'],
      ['eq', 'category', 'career'],
    ])
  })
})

describe('pagination', () => {
  it('reads the page, computes ranges and page counts, and writes page links', () => {
    expect(parsePage(new URLSearchParams('page=3'))).toBe(3)
    expect(parsePage(new URLSearchParams('page=-2'))).toBe(1)
    expect(parsePage(new URLSearchParams('page=2.5'))).toBe(1)
    expect(parsePage(new URLSearchParams(''))).toBe(1)
    expect(pageRange(1)).toEqual([0, 8])
    expect(pageRange(3)).toEqual([18, 26])
    expect(pageCount(0)).toBe(1)
    expect(pageCount(23)).toBe(3)
    expect(withPage(new URLSearchParams('city=vasteras&page=2'), 3)).toBe('?city=vasteras&page=3')
    expect(withPage(new URLSearchParams('page=2'), 1)).toBe('')
  })
})

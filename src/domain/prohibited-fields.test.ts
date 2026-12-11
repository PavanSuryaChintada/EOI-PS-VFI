// TC-15 / R-11: no form field or data column named like a personal identity number, passport or immigration
// document, and no personnummer-shaped values in seed data. Only names are checked (JSX name/id/htmlFor/autoComplete
// attributes, object keys and type members, query column arguments, SQL column lists, JSON keys), never prose:
// content that explains what we do not collect is allowed. The live schema is checked in supabase/tests/080_*.sql.
import { describe, expect, it } from 'vitest'

const PROHIBITED =
  /(personnummer|person_?nummer|personal_?id(entity)?_?num|passport|immigration|samordningsnummer|coordination_?number|national_?id)/i
const PERSONNUMMER_SHAPE = /\b\d{6,8}[-+]?\d{4}\b/g
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

const JSX_ATTR = /\b(?:name|id|htmlFor|autoComplete)=\{?["'`]([^"'`]+)["'`]/g
const OBJECT_KEY = /^\s*["']?([A-Za-z_$][\w$]*)["']?\??\s*:/gm
const QUERY_ARG = /\.(?:select|eq|neq|gt|gte|lt|lte|in|is|like|ilike|order|match|filter|contains|update|insert|upsert)\(\s*["'`]([^"'`]+)["'`]/g
const SQL_COLUMNS = /insert\s+into\s+[\w.]+\s*\(([^)]*)\)/gi
const JSON_KEY = /"([^"\\]+)"\s*:/g
// Translation catalogues: keys are message ids and values are prose, so only attributes and queries are checked.
const CATALOGUE = /\/(strings|i18n)\.ts$/

const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/domain/prohibited-fields.test.ts'], {
  query: '?raw', import: 'default', eager: true,
})
const seeds = import.meta.glob<string>('/supabase/seed/*.sql', { query: '?raw', import: 'default', eager: true })

function prohibitedNames(files: Record<string, string>, patternsFor: (file: string) => RegExp[]): string[] {
  return Object.entries(files).flatMap(([file, text]) =>
    patternsFor(file)
      .flatMap((p) => [...text.matchAll(p)].map((m) => m[1] ?? ''))
      .filter((name) => PROHIBITED.test(name))
      .map((name) => `${file}: ${name}`))
}

const sourcePatterns = (file: string) => (CATALOGUE.test(file) ? [JSX_ATTR, QUERY_ARG] : [JSX_ATTR, OBJECT_KEY, QUERY_ARG])
const seedPatterns = () => [SQL_COLUMNS, JSON_KEY]

function personnummerShaped(files: Record<string, string>): string[] {
  return Object.entries(files).flatMap(([file, text]) =>
    (text.replace(UUID, '').match(PERSONNUMMER_SHAPE) ?? []).map((v) => `${file}: ${v}`))
}

describe('TC-15 prohibited fields', () => {
  it('detects prohibited names and values in samples (self-check)', () => {
    expect(prohibitedNames({ 'a.tsx': '<input name="passport_no" />' }, sourcePatterns)).toHaveLength(1)
    expect(prohibitedNames({ 'b.ts': '  personnummer: string | null' }, sourcePatterns)).toHaveLength(1)
    expect(prohibitedNames({ 'c.ts': "supabase.from('profiles').select('id, nationalId')" }, sourcePatterns)).toHaveLength(1)
    expect(prohibitedNames({ 'd.sql': 'insert into public.profiles (id, immigration_doc) values' }, seedPatterns)).toHaveLength(1)
    expect(prohibitedNames({ 'e.sql': `'{"en": "Bring your passport."}'` }, seedPatterns)).toHaveLength(0)
    expect(prohibitedNames({ '/src/shared/strings.ts': "  privacy: 'We never ask for your passport.'," }, sourcePatterns)).toHaveLength(0)
    expect(personnummerShaped({ 'f.sql': "'19900101-1234', '0a000000-0000-4000-8000-000000000001'" })).toEqual(['f.sql: 19900101-1234'])
  })

  it('scans every source and seed file', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(10)
    expect(Object.keys(seeds).length).toBeGreaterThan(0)
  })

  it('no form field, DB column or query column in src is named that way', () => {
    expect(prohibitedNames(sources, sourcePatterns)).toEqual([])
  })

  it('no seed column or JSON key is named that way', () => {
    expect(prohibitedNames(seeds, seedPatterns)).toEqual([])
  })

  it('no personnummer-shaped values in seed data', () => {
    expect(personnummerShaped(seeds)).toEqual([])
  })
})

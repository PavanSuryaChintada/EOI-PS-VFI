import { describe, expect, it } from 'vitest'
import { authErrorKey, emailErrorKey, safeNext } from './auth'

describe('authErrorKey', () => {
  it('maps Supabase error codes', () => {
    expect(authErrorKey({ code: 'invalid_credentials', status: 400 })).toBe('invalidCredentials')
    expect(authErrorKey({ code: 'email_not_confirmed' })).toBe('emailNotConfirmed')
    expect(authErrorKey({ code: 'user_already_exists' })).toBe('userExists')
    expect(authErrorKey({ code: 'email_exists' })).toBe('userExists')
    expect(authErrorKey({ code: 'weak_password' })).toBe('weakPassword')
    expect(authErrorKey({ code: 'over_request_rate_limit' })).toBe('rateLimit')
  })
  it('detects rate limits and network failures without a code', () => {
    expect(authErrorKey({ status: 429 })).toBe('rateLimit')
    expect(authErrorKey({ name: 'AuthRetryableFetchError', status: 0 })).toBe('network')
  })
  it('falls back to a generic message', () => {
    expect(authErrorKey({ code: 'something_new', status: 500 })).toBe('generic')
  })
})

describe('emailErrorKey', () => {
  it('requires an email in a valid format', () => {
    expect(emailErrorKey('  ')).toBe('emailRequired')
    expect(emailErrorKey('name@')).toBe('emailInvalid')
    expect(emailErrorKey(' name@example.se ')).toBeNull()
  })
})

describe('safeNext', () => {
  it('keeps same-site paths', () => {
    expect(safeNext('/events/42?x=1')).toBe('/events/42?x=1')
  })
  it('rejects missing, absolute and protocol-relative targets', () => {
    expect(safeNext(null)).toBe('/checklist')
    expect(safeNext('https://evil.example')).toBe('/checklist')
    expect(safeNext('//evil.example')).toBe('/checklist')
    expect(safeNext('/\\evil.example')).toBe('/checklist')
  })
})

import type { Session } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { deriveRole, onboardingPatch, type Profile } from './session'

vi.mock('../shared/supabase', () => ({ supabase: {} }))

const session = { user: { id: 'u1' } } as unknown as Session
const profile = (patch: Partial<Profile> = {}): Profile => ({
  id: 'u1',
  display_name: null,
  role: 'user',
  situation: null,
  stage: null,
  municipality_id: null,
  language: 'en',
  networking_opt_in: false,
  created_at: '2026-12-11T00:00:00Z',
  updated_at: '2026-12-11T00:00:00Z',
  ...patch,
})

describe('deriveRole', () => {
  it('is guest without a session', () => {
    expect(deriveRole(null, null)).toBe('guest')
    expect(deriveRole(null, profile({ role: 'admin' }))).toBe('guest')
  })
  it('is user until the profile loads, then the profile role', () => {
    expect(deriveRole(session, null)).toBe('user')
    expect(deriveRole(session, profile({ role: 'organiser' }))).toBe('organiser')
    expect(deriveRole(session, profile({ role: 'super_admin' }))).toBe('super_admin')
  })
})

describe('onboardingPatch', () => {
  const choices = { situation: 'family' as const, municipalityId: 'vasteras', stage: 'recently_arrived' as const }

  it('copies guest choices into an empty profile', () => {
    expect(onboardingPatch(profile(), choices)).toEqual({ situation: 'family', municipality_id: 'vasteras', stage: 'recently_arrived' })
  })
  it('copies only the choices that were made', () => {
    expect(onboardingPatch(profile(), { situation: 'student', municipalityId: null, stage: null })).toEqual({ situation: 'student' })
  })
  it('never overwrites a profile that already has choices', () => {
    expect(onboardingPatch(profile({ municipality_id: 'vasteras' }), choices)).toBeNull()
  })
  it('returns null when there is nothing to copy', () => {
    expect(onboardingPatch(profile(), { situation: null, municipalityId: null, stage: null })).toBeNull()
  })
})

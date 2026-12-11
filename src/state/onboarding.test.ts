import { describe, expect, it } from 'vitest'
import { useOnboarding } from './onboarding'

describe('useOnboarding', () => {
  it('persists choices in localStorage', () => {
    useOnboarding.getState().update({ situation: 'student', municipalityId: 'vasteras' })
    const saved = JSON.parse(localStorage.getItem('wn-onboarding') ?? '{}') as { state: Record<string, unknown> }
    expect(saved.state).toMatchObject({ situation: 'student', municipalityId: 'vasteras', stage: null })
  })

  it('restores choices from localStorage', async () => {
    localStorage.setItem('wn-onboarding', JSON.stringify({ state: { situation: 'family', municipalityId: 'vasteras', stage: 'settled' }, version: 0 }))
    await useOnboarding.persist.rehydrate()
    expect(useOnboarding.getState()).toMatchObject({ situation: 'family', stage: 'settled' })
  })

  it('clear() resets every choice', () => {
    useOnboarding.getState().update({ situation: 'student', stage: 'pre_arrival' })
    useOnboarding.getState().clear()
    expect(useOnboarding.getState()).toMatchObject({ situation: null, municipalityId: null, stage: null })
  })
})

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Enums } from '../shared/db.types'

export type OnboardingChoices = {
  situation: Enums<'situation_kind'> | null
  municipalityId: string | null
  stage: Enums<'arrival_stage'> | null
}

export type OnboardingState = OnboardingChoices & {
  update: (patch: Partial<OnboardingChoices>) => void
  clear: () => void
}

const EMPTY: OnboardingChoices = { situation: null, municipalityId: null, stage: null }

/** Guest onboarding choices, kept in this browser until they are copied into a profile. */
export const useOnboarding = create<OnboardingState>()(
  persist(
    (set) => ({
      ...EMPTY,
      update: (patch) => set(patch),
      clear: () => set(EMPTY),
    }),
    { name: 'wn-onboarding' },
  ),
)

import type { Session, User } from '@supabase/supabase-js'
import { create } from 'zustand'
import type { Enums, Tables, TablesUpdate } from '../shared/db.types'
import { supabase } from '../shared/supabase'
import { useOnboarding, type OnboardingChoices } from './onboarding'

export type Profile = Tables<'profiles'>
export type Role = 'guest' | Enums<'app_role'>

export type SessionState = {
  session: Session | null
  user: User | null
  profile: Profile | null
  role: Role
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

/** guest without a session; otherwise the profile's role ('user' until the profile has loaded). */
export function deriveRole(session: Session | null, profile: Profile | null): Role {
  if (!session) return 'guest'
  return profile?.role ?? 'user'
}

/** The onboarding choices to copy into a profile, or null when the profile already has choices or there is nothing to copy. */
export function onboardingPatch(profile: Profile, choices: OnboardingChoices): TablesUpdate<'profiles'> | null {
  if (profile.situation || profile.stage || profile.municipality_id) return null
  const patch: TablesUpdate<'profiles'> = {}
  if (choices.situation) patch.situation = choices.situation
  if (choices.stage) patch.stage = choices.stage
  if (choices.municipalityId) patch.municipality_id = choices.municipalityId
  return Object.keys(patch).length > 0 ? patch : null
}

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error || !data) return null
  const patch = onboardingPatch(data, useOnboarding.getState())
  if (!patch) return data
  const updated = await supabase.from('profiles').update(patch).eq('id', userId).select('*').single()
  return updated.data ?? data
}

export const useSession = create<SessionState>()((set, get) => ({
  session: null,
  user: null,
  profile: null,
  role: 'guest',
  loading: true,
  refreshProfile: async () => {
    const { session } = get()
    if (!session) return
    const profile = await loadProfile(session.user.id)
    set({ profile, role: deriveRole(session, profile), loading: false })
  },
  signOut: async () => {
    // Local scope: clears this browser's session without a server call (which fails after account deletion).
    await supabase.auth.signOut({ scope: 'local' })
    set({ session: null, user: null, profile: null, role: 'guest', loading: false })
  },
}))

const get = () => useSession.getState()
const set = (patch: Partial<SessionState>) => useSession.setState(patch)
let started = false

/** Keeps the store in sync with Supabase auth. Call once at startup (main.tsx). */
export function startSessionSync(): void {
  if (started) return
  started = true
  supabase.auth.onAuthStateChange((_event, session) => {
    const prev = get().user?.id
    const userId = session?.user.id
    if (!session) {
      set({ session: null, user: null, profile: null, role: 'guest', loading: false })
      return
    }
    const sameUser = prev === userId && get().profile
    set({ session, user: session.user, ...(sameUser ? {} : { loading: true, role: deriveRole(session, null) }) })
    // Supabase warns against awaiting its own calls inside this callback; defer the profile load.
    if (!sameUser) setTimeout(() => void get().refreshProfile(), 0)
  })
}


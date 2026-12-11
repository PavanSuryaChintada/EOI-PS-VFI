import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { User } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fake, ok } from '../info/fakeSupabase'
import { useOnboarding } from '../../state/onboarding'
import { useSession, type Profile } from '../../state/session'
import OnboardingPage from './OnboardingPage'

vi.mock('../../shared/supabase', async () => (await import('../info/fakeSupabase')).module)

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/start" element={<OnboardingPage />} />
        <Route path="/checklist" element={<p>Checklist page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fake.reset((target) => (target === 'municipalities' ? ok([{ id: 'vasteras', name: 'Västerås' }]) : ok(null)))
  useOnboarding.getState().clear()
  useSession.setState({ session: null, user: null, profile: null, role: 'guest', loading: false })
})

describe('OnboardingPage', () => {
  it('blocks Continue without a choice, then walks all three steps as a guest', async () => {
    const user = userEvent.setup()
    renderAt('/start')
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByText('Choose who you are, then select Continue.')).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Family with children' }))
    expect(screen.queryByText('Choose who you are, then select Continue.')).not.toBeInTheDocument()
    expect(useOnboarding.getState().situation).toBe('family')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByText('Choose a municipality, then select Continue.')).toBeInTheDocument()
    await user.selectOptions(await screen.findByLabelText('Municipality'), 'vasteras')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByText('Step 3 of 3')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Back' }))
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
    expect(screen.getByLabelText('Municipality')).toHaveValue('vasteras')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await user.click(screen.getByRole('radio', { name: 'Recently arrived (under 3 months)' }))
    await user.click(screen.getByRole('button', { name: 'Show my checklist' }))
    expect(await screen.findByText('Checklist page')).toBeInTheDocument()
    expect(useOnboarding.getState()).toMatchObject({ situation: 'family', municipalityId: 'vasteras', stage: 'recently_arrived' })
    expect(fake.calls.some((c) => c.target === 'profiles')).toBe(false)
  }, 30_000) // many steps; slow on a busy machine

  it('sends a guest back to the first unanswered step', async () => {
    renderAt('/start?step=3')
    await userEvent.click(screen.getByRole('radio', { name: 'Before arrival' }))
    await userEvent.click(screen.getByRole('button', { name: 'Show my checklist' }))
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
    expect(screen.getByText('Choose who you are, then select Continue.')).toBeInTheDocument()
  })

  it('saves the answers to the profile when signed in', async () => {
    const refreshProfile = vi.fn(async () => {})
    useSession.setState({ user: { id: 'u1' } as User, profile: { situation: 'student' } as Profile, role: 'user', refreshProfile })
    useOnboarding.getState().update({ municipalityId: 'vasteras', stage: 'pre_arrival' })
    renderAt('/start?step=3')
    await userEvent.click(screen.getByRole('button', { name: 'Show my checklist' }))
    expect(await screen.findByText('Checklist page')).toBeInTheDocument()
    const update = fake.calls.find((c) => c.target === 'profiles')
    expect(update?.ops).toEqual(['update', 'eq'])
    expect(update?.args[1]).toEqual([{ situation: 'student', stage: 'pre_arrival', municipality_id: 'vasteras' }])
    expect(update?.args[2]).toEqual(['id', 'u1'])
    expect(refreshProfile).toHaveBeenCalledOnce()
  })
})

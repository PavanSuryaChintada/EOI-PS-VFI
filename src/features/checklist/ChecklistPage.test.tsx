import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { User } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fake, ok, type Reply } from '../info/fakeSupabase'
import { useOnboarding } from '../../state/onboarding'
import { useSession, type Profile } from '../../state/session'
import ChecklistPage from './ChecklistPage'

vi.mock('../../shared/supabase', async () => (await import('../info/fakeSupabase')).module)

const source = { publisher: 'Skatteverket', url: 'https://www.skatteverket.se/moving', last_checked: '2026-12-01' }
const TASKS = [
  { id: 't1', area_id: 'population_registration', title: { en: 'Register your move' }, summary: { en: 'Tell Skatteverket you live here.' }, info_sources: source, info_items: { slug: 'register', area_id: 'population_registration' } },
  { id: 't2', area_id: 'children_school', title: { en: 'Apply for preschool' }, summary: { en: 'Apply through the municipality.' }, info_sources: null, info_items: null },
]
const AREAS = [
  { id: 'population_registration', title: { en: 'Population registration' } },
  { id: 'children_school', title: { en: 'Children and school' } },
]

function replies(insert: Reply = ok(null)) {
  fake.reset((target, ops) => {
    if (target === 'checklist_for') return ok(TASKS)
    if (target === 'info_areas') return ok(AREAS)
    if (target === 'municipalities') return ok({ name: 'Västerås' })
    if (target === 'app_settings') return ok({ value: 90 })
    if (target === 'user_checklist_tasks') return ops.includes('insert') ? insert : ok([])
    return ok([])
  })
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <ChecklistPage />
    </MemoryRouter>,
  )

beforeEach(() => {
  replies()
  useOnboarding.getState().clear()
  useSession.setState({ session: null, user: null, profile: null, role: 'guest', loading: false })
})

describe('ChecklistPage', () => {
  it('asks a guest without answers to start', () => {
    renderPage()
    expect(screen.getByRole('link', { name: 'Start my checklist' })).toHaveAttribute('href', '/start')
  })

  it('shows grouped tasks with source and links; a guest tick prompts sign-in and is not saved', async () => {
    useOnboarding.getState().update({ situation: 'family', municipalityId: 'vasteras', stage: 'recently_arrived' })
    renderPage()
    expect(await screen.findByText('0 of 2 tasks done')).toBeInTheDocument()
    expect(screen.getByText('Based on: Family with children · Västerås · Recently arrived (under 3 months)')).toBeInTheDocument()
    // First unfinished group is open, the other collapsed.
    expect(screen.getByRole('button', { name: /Population registration/ })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /Children and school/ })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('link', { name: /Open official page: Register your move/ })).toHaveAttribute('target', '_blank')
    expect(screen.getByRole('link', { name: 'Read more: Register your move' })).toHaveAttribute('href', '/info/population_registration/register')

    await userEvent.click(screen.getByRole('checkbox', { name: 'Register your move' }))
    expect(screen.getByText('Sign in to save your progress')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in?next=/checklist')
    expect(fake.calls.some((c) => c.target === 'user_checklist_tasks')).toBe(false)
  })

  it('saves a tick for a signed-in user', async () => {
    useSession.setState({
      user: { id: 'u1' } as User,
      profile: { situation: 'family', stage: 'recently_arrived', municipality_id: 'vasteras' } as Profile,
      role: 'user',
    })
    renderPage()
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Register your move' }))
    expect(screen.getByText('1 of 2 tasks done')).toBeInTheDocument()
    const insert = fake.calls.find((c) => c.target === 'user_checklist_tasks' && c.ops.includes('insert'))
    expect(insert?.args[1]).toEqual([{ user_id: 'u1', task_id: 't1' }])
    expect(screen.queryByText('Sign in to save your progress')).not.toBeInTheDocument()
  })

  it('rolls back and explains when saving fails', async () => {
    replies({ data: null, error: { message: 'network' } })
    useSession.setState({
      user: { id: 'u1' } as User,
      profile: { situation: 'family', stage: 'recently_arrived', municipality_id: 'vasteras' } as Profile,
      role: 'user',
    })
    renderPage()
    const box = await screen.findByRole('checkbox', { name: 'Register your move' })
    await userEvent.click(box)
    expect(await screen.findByText('We could not save this change. Check your connection and try again.')).toBeInTheDocument()
    expect(box).not.toBeChecked()
    expect(screen.getByText('0 of 2 tasks done')).toBeInTheDocument()
  })
})

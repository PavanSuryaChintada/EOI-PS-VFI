import type { ReactNode } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from '@supabase/supabase-js'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession, type Profile } from '../../state/session'
import { useUi } from '../../state/ui'
import EventDetailPage from './EventDetailPage'
import EventLivePage from './EventLivePage'
import EventsPage from './EventsPage'
import FeedbackPage from './FeedbackPage'
import { fake } from './testSupabase'

vi.mock('../../shared/supabase', async () => (await import('./testSupabase')).mockModule)
// Full page renders with userEvent can exceed the 5 s default on a loaded machine.
vi.setConfig({ testTimeout: 20_000 })

const ID = '0e000000-0000-4000-8000-000000000001'
const hours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString()
const event = (over: Record<string, unknown> = {}) => ({
  id: ID,
  title: 'Welcome to Västerås',
  summary: 'First steps.',
  description: 'A relaxed evening.',
  agenda: [{ time: '17:30', title: 'Welcome' }],
  category: 'welcome',
  format: 'on_site',
  municipality_id: 'vasteras',
  venue: 'Newcomer Hub',
  address: 'Västerås',
  online_url: null,
  starts_at: hours(72),
  ends_at: hours(74),
  capacity: 40,
  registered_count: 2,
  languages: ['en', 'sv'],
  audience: [],
  step_free: true,
  accessibility_notes: null,
  preparation: null,
  price_note: 'Free',
  external_ticket_url: null,
  networking_enabled: false,
  status: 'approved',
  organisers: { name: 'Newcomer Network', kind: 'community', status: 'approved' },
  ...over,
})

function signIn(signedIn: boolean) {
  useSession.setState(
    signedIn
      ? { user: { id: 'u1' } as User, role: 'user', loading: false, profile: { id: 'u1', networking_opt_in: false, situation: 'family', municipality_id: 'vasteras' } as Profile }
      : { user: null, role: 'guest', loading: false, profile: null },
  )
}

function renderAt(path: string, route: string, element: ReactNode) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={route} element={element} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fake.reset()
  useUi.setState({ lang: 'en' })
})

describe('EventsPage filters', () => {
  it('turns URL filters into the query and updates it when a filter changes', async () => {
    signIn(false)
    fake.results.municipalities = { data: [{ id: 'vasteras', name: 'Västerås' }], error: null }
    fake.results.events = { data: [event()], error: null }
    renderAt('/events?city=vasteras&lang=hi&stepfree=1', '/events', <EventsPage />)

    expect(await screen.findByRole('heading', { name: '1 event in Västerås' })).toBeInTheDocument()
    const calls = fake.on('events').map((c) => [c.method, ...c.args])
    expect(calls).toContainEqual(['eq', 'municipality_id', 'vasteras'])
    expect(calls).toContainEqual(['contains', 'languages', ['hi']])
    expect(calls).toContainEqual(['eq', 'step_free', true])
    expect(screen.getByRole('link', { name: 'Welcome to Västerås' })).toHaveAttribute('href', `/events/${ID}`)

    await userEvent.selectOptions(screen.getAllByLabelText('Format')[0] as HTMLElement, 'online')
    await waitFor(() => expect(fake.on('events').map((c) => [c.method, ...c.args])).toContainEqual(['eq', 'format', 'online']))
  })
})

describe('EventDetailPage register button', () => {
  const show = () => renderAt(`/events/${ID}`, '/events/:id', <EventDetailPage />)

  it('asks guests to sign in and come back', async () => {
    signIn(false)
    fake.results.events = { data: event(), error: null }
    show()
    const link = await screen.findByRole('link', { name: 'Sign in to register' })
    expect(link).toHaveAttribute('href', `/sign-in?next=${encodeURIComponent(`/events/${ID}`)}`)
  })

  it('disables Register when the event is full', async () => {
    signIn(true)
    fake.results.events = { data: event({ capacity: 2, registered_count: 2 }), error: null }
    fake.results.event_registrations = { data: null, error: null }
    fake.results.notifications = { data: null, error: null }
    show()
    expect(await screen.findByRole('button', { name: 'Register' })).toBeDisabled()
    expect(screen.getByText('This event is full.')).toBeInTheDocument()
  })

  it('registers, then shows the confirmation, reminder, calendar and cancel', async () => {
    signIn(true)
    fake.results.events = { data: event(), error: null }
    fake.results.event_registrations = { data: null, error: null }
    fake.results.notifications = { data: null, error: null }
    show()
    const register = await screen.findByRole('button', { name: 'Register' })
    fake.results.event_registrations = { data: { status: 'registered', networking_opt_in: false, checked_in_at: null }, error: null }
    fake.results.notifications = { data: { due_at: hours(48) }, error: null }
    await userEvent.click(register)

    expect(fake.on('rpc')).toContainEqual({ target: 'rpc', method: 'register_for_event', args: [{ p_event: ID }] })
    expect(await screen.findByText('You are registered')).toBeInTheDocument()
    expect(screen.getByText(/Reminder set for 1 day before/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to calendar' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel registration' }))
    expect(screen.getByRole('button', { name: 'Yes, cancel registration' })).toBeInTheDocument()
  })

  it('shows a translated message, not the raw error code', async () => {
    signIn(true)
    fake.results.events = { data: event(), error: null }
    fake.results.event_registrations = { data: null, error: null }
    fake.results.notifications = { data: null, error: null }
    fake.rpc.register_for_event = { data: null, error: { message: 'event_full', code: 'P0001' } }
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Register' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('This event is full.')
    expect(screen.queryByText('event_full')).not.toBeInTheDocument()
  })
})

describe('FeedbackPage', () => {
  it('requires a rating and reports a duplicate in plain words', async () => {
    signIn(true)
    fake.results.events = { data: event({ starts_at: hours(-50), ends_at: hours(-48) }), error: null }
    fake.results.event_registrations = { data: { status: 'registered', networking_opt_in: false, checked_in_at: hours(-49) }, error: null }
    fake.results.event_feedback = { data: null, error: null }
    fake.results['event_feedback.insert'] = { data: null, error: { message: 'duplicate key value violates unique constraint', code: '23505' } }
    renderAt(`/my-events/${ID}/feedback`, '/my-events/:id/feedback', <FeedbackPage />)

    const send = await screen.findByRole('button', { name: 'Send feedback' })
    await userEvent.click(send)
    expect(screen.getByText('Choose a rating from 1 to 5.')).toBeInTheDocument()

    expect(screen.getByRole('group', { name: 'How would you rate this event?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: /4\s*Very good/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /anonymously/ }))
    await userEvent.click(send)
    expect(await screen.findByText('You have already shared feedback for this event.')).toBeInTheDocument()
    const insert = fake.on('event_feedback').find((c) => c.method === 'insert')
    expect(insert?.args[0]).toMatchObject({ event_id: ID, user_id: 'u1', rating: 4, consent_anonymous_use: true })
  })
})

describe('EventLivePage poll', () => {
  it('votes and then shows results as text', async () => {
    signIn(true)
    fake.results.events = { data: event({ starts_at: hours(-0.5), ends_at: hours(2) }), error: null }
    fake.results.event_registrations = { data: { status: 'registered', networking_opt_in: false, checked_in_at: null }, error: null }
    fake.results.event_updates = { data: [], error: null }
    fake.results.event_questions = { data: [], error: null }
    fake.results.event_polls = {
      data: [{ id: 'p1', question: 'Which topic next week?', event_poll_options: [{ id: 'o1', label: 'Housing', sort: 1 }, { id: 'o2', label: 'Jobs', sort: 2 }] }],
      error: null,
    }
    fake.results.event_poll_votes = { data: [], error: null }
    fake.results['event_poll_votes.insert'] = { data: null, error: null }
    fake.rpc.poll_results = { data: [{ option_id: 'o1', label: 'Housing', votes: 0 }, { option_id: 'o2', label: 'Jobs', votes: 1 }], error: null }
    renderAt(`/events/${ID}/live`, '/events/:id/live', <EventLivePage />)

    expect(await screen.findByRole('button', { name: 'Check in' })).toBeInTheDocument()
    const poll = await screen.findByRole('group', { name: 'Which topic next week?' })
    await userEvent.click(screen.getByRole('button', { name: 'Vote' }))
    expect(screen.getByText('Choose an option first.')).toBeInTheDocument()

    expect(poll).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Jobs' }))
    fake.results.event_poll_votes = { data: [{ poll_id: 'p1', option_id: 'o2' }], error: null }
    await userEvent.click(screen.getByRole('button', { name: 'Vote' }))

    const insert = fake.on('event_poll_votes').find((c) => c.method === 'insert')
    expect(insert?.args[0]).toEqual({ poll_id: 'p1', user_id: 'u1', option_id: 'o2' })
    expect(await screen.findByText('1 vote (100%)')).toBeInTheDocument()
    expect(screen.getByText('Thank you for voting. Results so far:')).toBeInTheDocument()
  })
})

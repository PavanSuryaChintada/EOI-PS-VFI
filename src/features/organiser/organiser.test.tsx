import type { User } from '@supabase/supabase-js'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession } from '../../state/session'

// The event form is large; jsdom renders it slowly when the machine is busy.
vi.setConfig({ testTimeout: 15_000 })

const { fake, responses } = await vi.hoisted(async () => {
  const { fakeSupabase } = await import('./fakeSupabase')
  const responses: Parameters<typeof fakeSupabase>[0] = {}
  return { fake: fakeSupabase(responses), responses }
})
vi.mock('../../shared/supabase', async () => ({ supabase: fake.client, unwrap: (await import('./fakeSupabase')).unwrap }))

const { default: OrganiserEventFormPage } = await import('./OrganiserEventFormPage')
const { default: OrganiserApplyPage } = await import('./OrganiserApplyPage')
const { RegistrationsSection } = await import('./ManageSections')

const ok = (data: unknown) => ({ data, error: null })

beforeEach(() => {
  for (const k of Object.keys(responses)) delete responses[k]
  fake.calls.length = 0
  fake.rpcCalls.length = 0
  useSession.setState({ user: { id: 'u1' } as User, role: 'organiser', loading: false })
})

describe('OrganiserEventFormPage (create)', () => {
  beforeEach(() => {
    responses['rpc.my_organiser_id'] = ok('org1')
    responses['municipalities.select'] = ok([{ id: 'vasteras', name: 'Västerås' }])
    responses['events.insert'] = ok({ id: 'new1' })
  })

  const renderForm = () =>
    render(
      <MemoryRouter initialEntries={['/organiser/events/new']}>
        <Routes>
          <Route path="/organiser/events/new" element={<OrganiserEventFormPage />} />
          <Route path="/organiser/events/:id" element={<p>Manage page</p>} />
        </Routes>
      </MemoryRouter>,
    )

  const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

  async function fillValidEvent() {
    await screen.findByLabelText('Title')
    change('Title', 'Welcome evening')
    change('Summary', 'Meet other newcomers.')
    change('Category', 'welcome')
    change('Municipality', 'vasteras')
    change('Venue', 'Newcomer Hub')
    change('Start date', '2027-01-01')
    change('End date', '2027-01-01')
    change('Start time', '18:00')
    change('End time', '20:00')
    change('Number of seats', '40')
    return userEvent.setup()
  }

  it('shows an error summary linked to the fields and does not save', async () => {
    renderForm()
    await userEvent.click(await screen.findByRole('button', { name: 'Submit for review' }))
    const summary = await screen.findByRole('alert')
    expect(summary).toHaveTextContent('There is a problem')
    expect(screen.getByRole('link', { name: 'Enter a title.' })).toHaveAttribute('href', '#ev-title')
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Title')).toHaveAccessibleDescription(expect.stringContaining('Enter a title.'))
    expect(fake.calls.some((c) => c.op === 'insert')).toBe(false)
  })

  it('submits a pending event in UTC for the approved organisation, then opens the manage page', async () => {
    renderForm()
    const user = await fillValidEvent()
    await user.click(screen.getByRole('button', { name: 'Submit for review' }))
    expect(await screen.findByText('Manage page')).toBeInTheDocument()
    const insert = fake.calls.find((c) => c.table === 'events' && c.op === 'insert')
    expect(insert?.payload).toMatchObject({
      organiser_id: 'org1',
      status: 'pending',
      title: 'Welcome evening',
      starts_at: '2027-01-01T17:00:00.000Z',
      ends_at: '2027-01-01T19:00:00.000Z',
      capacity: 40,
      municipality_id: 'vasteras',
    })
  })

  it('saves a draft with status draft', async () => {
    renderForm()
    const user = await fillValidEvent()
    await user.click(screen.getByRole('button', { name: 'Save as draft' }))
    await screen.findByText('Manage page')
    expect(fake.calls.find((c) => c.op === 'insert')?.payload).toMatchObject({ status: 'draft' })
  })

  it('explains a refused save in plain words', async () => {
    responses['events.insert'] = { data: null, error: { code: '42501', message: 'new row violates row-level security policy' } }
    renderForm()
    const user = await fillValidEvent()
    await user.click(screen.getByRole('button', { name: 'Submit for review' }))
    expect(await screen.findByText('You do not have permission to do this.')).toBeInTheDocument()
  })
})

describe('OrganiserApplyPage', () => {
  it('sends an application for the signed-in user and then shows its status', async () => {
    responses['organisers.select'] = ok(null)
    responses['organisers.insert'] = ok(null)
    render(
      <MemoryRouter>
        <OrganiserApplyPage />
      </MemoryRouter>,
    )
    const user = userEvent.setup()
    fireEvent.change(await screen.findByLabelText('Organisation name'), { target: { value: 'Parents club' } })
    fireEvent.change(screen.getByLabelText('Type of organisation'), { target: { value: 'community' } })
    fireEvent.change(screen.getByLabelText('About your organisation'), { target: { value: 'We run family activities.' } })
    responses['organisers.select'] = ok({ id: 'o1', owner_id: 'u1', name: 'Parents club', kind: 'community', status: 'pending', review_note: null })
    await user.click(screen.getByRole('button', { name: 'Send application' }))
    expect(fake.calls.find((c) => c.op === 'insert')?.payload).toEqual({
      owner_id: 'u1',
      name: 'Parents club',
      kind: 'community',
      website: null,
      description: 'We run family activities.',
    })
    expect(await screen.findByText('Your application is being reviewed')).toBeInTheDocument()
  })

  it('checks the website is an https link', async () => {
    responses['organisers.select'] = ok(null)
    render(
      <MemoryRouter>
        <OrganiserApplyPage />
      </MemoryRouter>,
    )
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Website (optional)'), 'http://example.com')
    await user.click(screen.getByRole('button', { name: 'Send application' }))
    expect(screen.getByLabelText('Website (optional)')).toHaveAttribute('aria-invalid', 'true')
    expect(fake.calls.some((c) => c.op === 'insert')).toBe(false)
  })
})

describe('RegistrationsSection', () => {
  const registrant = { user_id: 'u2', display_name: 'Asha', status: 'registered', registered_at: '2026-12-09T10:00:00Z', checked_in_at: null }

  it('marks a registrant as checked in through the server function', async () => {
    responses['rpc.event_registrants'] = ok([registrant, { ...registrant, user_id: 'u3', display_name: null, status: 'cancelled' }])
    render(<RegistrationsSection eventId="e1" />)
    expect(screen.queryByText('Member')).not.toBeInTheDocument() // cancelled registrations are not listed
    await userEvent.click(await screen.findByRole('button', { name: 'Mark Asha as checked in' }))
    await waitFor(() =>
      expect(fake.rpcCalls).toContainEqual({ name: 'organiser_mark_checked_in', args: { p_event: 'e1', p_user: 'u2' } }),
    )
  })

  it('shows a translated message when the server refuses', async () => {
    responses['rpc.event_registrants'] = ok([registrant])
    responses['rpc.organiser_mark_checked_in'] = { data: null, error: { code: 'P0001', message: 'forbidden' } }
    render(<RegistrationsSection eventId="e1" />)
    await userEvent.click(await screen.findByRole('button', { name: 'Mark Asha as checked in' }))
    expect(await screen.findByText('You do not have permission to do this.')).toBeInTheDocument()
  })
})

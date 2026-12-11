import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession } from '../../state/session'
import AdminEventsPage from './AdminEventsPage'
import AdminReportsPage from './AdminReportsPage'
import { InvitationsPanel } from './InvitationsPanel'
import { query } from './testUtils'

const { from, rpc, unwrap } = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  unwrap: (res: { data: unknown; error: { message: string } | null }) => {
    if (res.error) throw new Error(res.error.message)
    return res.data
  },
}))
vi.mock('../../shared/supabase', () => ({ supabase: { from, rpc }, unwrap }))

const tables: Record<string, unknown> = {}
const rpcData: Record<string, unknown> = {}

beforeEach(() => {
  for (const k of Object.keys(tables)) delete tables[k]
  for (const k of Object.keys(rpcData)) delete rpcData[k]
  from.mockReset().mockImplementation((table: string) => query({ data: tables[table] ?? [] }))
  rpc.mockReset().mockImplementation((name: string) => query({ data: rpcData[name] ?? null }))
  useSession.setState({ role: 'admin' })
})

const pendingEvent = {
  id: 'e1',
  title: 'Community information evening',
  summary: 'Meet cultural associations.',
  description: 'Local associations present what they do.',
  agenda: [{ time: '18:00', title: 'Associations present' }],
  category: 'embassy_community',
  format: 'on_site',
  venue: 'Community Hall',
  address: 'Västerås',
  online_url: null,
  starts_at: '2026-12-29T17:00:00Z',
  ends_at: '2026-12-29T19:00:00Z',
  capacity: 60,
  registered_count: 0,
  languages: ['en', 'sv'],
  audience: [],
  step_free: true,
  accessibility_notes: null,
  price_note: 'Free',
  status: 'pending',
  organisers: { name: 'Västerås Newcomer Network', kind: 'community' },
}

const renderAt = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('AdminEventsPage', () => {
  it('shows the full pending event and approves it with the note', async () => {
    tables.events = [pendingEvent]
    renderAt(<AdminEventsPage />)
    expect(await screen.findByRole('heading', { name: 'Community information evening' })).toBeInTheDocument()
    expect(screen.getByText('Västerås Newcomer Network (Community group)')).toBeInTheDocument()
    expect(screen.getByText('English, Svenska')).toBeInTheDocument()
    expect(screen.getByText('Associations present')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Note to the organiser (optional)'), 'Looks good')
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
    expect(rpc).toHaveBeenCalledWith('review_event', { p_event: 'e1', p_approve: true, p_note: 'Looks good' })
    expect(await screen.findByText('Event approved. It is now listed on the public events page.')).toBeInTheDocument()
  })

  it('rejects, and translates a database error code', async () => {
    tables.events = [pendingEvent]
    rpc.mockImplementation((name: string) => query(name === 'review_event' ? { data: null, error: { message: 'not_pending' } } : { data: null }))
    renderAt(<AdminEventsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Reject' }))
    expect(rpc).toHaveBeenCalledWith('review_event', { p_event: 'e1', p_approve: false, p_note: undefined })
    expect(await screen.findByRole('alert')).toHaveTextContent('This has already been reviewed by someone else.')
  })
})

describe('AdminReportsPage', () => {
  it('previews the reported post and hides it', async () => {
    tables.reports = [
      { id: 'r1', target_type: 'community_post', target_id: 'p1', reason: 'Looks like a rental scam.', status: 'open', created_at: '2026-12-10T10:00:00Z', resolved_at: null },
    ]
    tables.community_posts = [{ id: 'p1', body: 'Pay a deposit by message.', author_name: 'Priya', hidden: false, communities: { name: 'Västerås newcomers' } }]
    renderAt(<AdminReportsPage />)
    expect(await screen.findByText('Pay a deposit by message.')).toBeInTheDocument()
    expect(screen.getByText('Group post by Priya in Västerås newcomers')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Hide content' }))
    expect(rpc).toHaveBeenCalledWith('resolve_report', { p_report: 'r1', p_action: 'hide' })
    expect(await screen.findByText('Content hidden and report closed.')).toBeInTheDocument()
  })
})

describe('InvitationsPanel', () => {
  it('creates an invitation and offers the link and an email draft', async () => {
    rpcData.invite_role = { id: 'i1', email: 'new@example.com', role: 'content_admin', token: 'tok-1', expires_at: '2026-12-25T12:00:00Z', accepted_at: null, revoked_at: null }
    renderAt(<InvitationsPanel roles={['organiser', 'content_admin']} />)
    await userEvent.type(screen.getByLabelText('Email address'), 'New@Example.com')
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'content_admin')
    await userEvent.click(screen.getByRole('button', { name: 'Create invitation' }))
    expect(rpc).toHaveBeenCalledWith('invite_role', { p_email: 'New@Example.com', p_role: 'content_admin', p_note: undefined })
    expect(await screen.findByText(`${window.location.origin}/invite/tok-1`)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open email draft' }).getAttribute('href')).toMatch(/^mailto:new%40example\.com\?subject=Invitation%3A%20Content%20admin/)
  })

  it('refuses an invalid email before calling the database', async () => {
    renderAt(<InvitationsPanel roles={['organiser']} />)
    await userEvent.type(screen.getByLabelText('Email address'), 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: 'Create invitation' }))
    expect(screen.getByText('Enter an email address, for example name@example.com.')).toBeInTheDocument()
    expect(rpc).not.toHaveBeenCalledWith('invite_role', expect.anything())
  })
})

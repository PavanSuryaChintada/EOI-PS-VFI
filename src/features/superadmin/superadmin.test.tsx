import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from '@supabase/supabase-js'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession } from '../../state/session'
import { query } from '../admin/testUtils'
import SuperSettingsPage from './SuperSettingsPage'
import SuperUsersPage from './SuperUsersPage'

const { from, rpc, unwrap } = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  unwrap: (res: { data: unknown; error: { message: string } | null }) => {
    if (res.error) throw new Error(res.error.message)
    return res.data
  },
}))
vi.mock('../../shared/supabase', () => ({ supabase: { from, rpc }, unwrap }))

const users = [
  { id: 'me', email: 'superadmin@example.com', display_name: 'Erik', role: 'super_admin', created_at: '2026-12-01T10:00:00Z', last_sign_in_at: null },
  { id: 'u2', email: 'newcomer@example.com', display_name: 'Meera', role: 'user', created_at: '2026-12-02T10:00:00Z', last_sign_in_at: null },
]

beforeEach(() => {
  from.mockReset().mockImplementation((table: string) =>
    query({ data: table === 'app_settings' ? [{ key: 'stale_after_days', value: 90 }, { key: 'reminder_lead_hours', value: 24 }] : [] }),
  )
  rpc.mockReset().mockImplementation((name: string) => query({ data: name === 'list_users' ? users : name === 'system_overview' ? {} : null }))
  useSession.setState({ role: 'super_admin', user: { id: 'me' } as User })
})

describe('SuperUsersPage', () => {
  it('changes a role only after confirmation, and keeps your own row read-only', async () => {
    render(
      <MemoryRouter>
        <SuperUsersPage />
      </MemoryRouter>,
    )
    const row = (await screen.findByRole('rowheader', { name: 'newcomer@example.com' })).closest('tr') as HTMLElement
    expect(screen.getByText('You cannot change your own role.')).toBeInTheDocument()

    await userEvent.selectOptions(within(row).getByLabelText('New role for newcomer@example.com'), 'admin')
    await userEvent.click(within(row).getByRole('button', { name: 'Change role: newcomer@example.com' }))
    expect(screen.getByText('Change the role of newcomer@example.com from Member to Admin?')).toBeInTheDocument()
    expect(rpc).not.toHaveBeenCalledWith('set_user_role', expect.anything())

    await userEvent.click(screen.getByRole('button', { name: 'Yes, change the role' }))
    expect(rpc).toHaveBeenCalledWith('set_user_role', { p_user: 'u2', p_role: 'admin' })
    expect(await screen.findByText('Role changed. newcomer@example.com is now Admin.')).toBeInTheDocument()
  })
})

describe('SuperSettingsPage', () => {
  it('validates the range before saving', async () => {
    render(
      <MemoryRouter>
        <SuperSettingsPage />
      </MemoryRouter>,
    )
    const field = await screen.findByLabelText('Days before a source may be out of date')
    await userEvent.clear(field)
    await userEvent.type(field, '400')
    await userEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(screen.getByText('Enter a whole number from 1 to 365.')).toBeInTheDocument()
    expect(from).not.toHaveBeenCalledWith('app_settings', expect.anything())

    await userEvent.clear(field)
    await userEvent.type(field, '60')
    await userEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(await screen.findByText('Settings saved.')).toBeInTheDocument()
  })
})

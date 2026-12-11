import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from '@supabase/supabase-js'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fake, ok } from '../info/fakeSupabase'
import { useSession, type Profile } from '../../state/session'
import { AccountDeletedNotice } from './AccountDeletedNotice'
import AccountPage from './AccountPage'

vi.mock('../../shared/supabase', async () => (await import('../info/fakeSupabase')).module)

const PROFILE: Profile = {
  id: 'u1',
  display_name: 'Asha',
  role: 'user',
  situation: 'family',
  stage: 'recently_arrived',
  municipality_id: 'vasteras',
  language: 'en',
  networking_opt_in: false,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
}

const signOut = vi.fn(async () => {})
const refreshProfile = vi.fn(async () => {})

beforeEach(() => {
  fake.reset((target) => {
    if (target === 'municipalities') return ok([{ id: 'vasteras', name: 'Västerås' }])
    if (target === 'saved_items') return ok([])
    if (target === 'export_my_data') return ok({ profile: { display_name: 'Asha' } })
    return ok(null)
  })
  signOut.mockClear()
  useSession.setState({
    user: { id: 'u1', email: 'asha@example.com' } as User,
    profile: PROFILE,
    role: 'user',
    loading: false,
    signOut,
    refreshProfile,
  })
  render(
    <MemoryRouter initialEntries={['/account']}>
      <Routes>
        <Route path="/account" element={<AccountPage />} />
        <Route path="/" element={<AccountDeletedNotice />} />
      </Routes>
    </MemoryRouter>,
  )
})

afterEach(() => vi.restoreAllMocks())

const callsTo = (target: string) => fake.calls.filter((c) => c.target === target)

describe('AccountPage', () => {
  it('saves only the profile columns users may change', async () => {
    const name = screen.getByLabelText('Display name (optional)')
    await userEvent.clear(name)
    await userEvent.type(name, 'Asha K')
    await userEvent.selectOptions(screen.getByLabelText('Your situation'), 'student')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Your details are saved.')).toBeInTheDocument()
    const update = callsTo('profiles').find((c) => c.ops[0] === 'update')
    expect(update?.args[1]?.[0]).toEqual({
      display_name: 'Asha K',
      situation: 'student',
      stage: 'recently_arrived',
      municipality_id: 'vasteras',
      language: 'en',
    })
    expect(update?.ops).toEqual(['update', 'eq'])
  })

  it('blocks a display name over 80 characters', async () => {
    const name = screen.getByLabelText('Display name (optional)')
    await userEvent.clear(name)
    await userEvent.click(name)
    await userEvent.paste('a'.repeat(81))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByText('Use 80 characters or fewer.')).toBeInTheDocument()
    expect(callsTo('profiles')).toHaveLength(0)
  })

  it('saves the networking consent on its own', async () => {
    await userEvent.click(screen.getByLabelText('Let other attendees see me'))
    expect(await screen.findByText('Other attendees who also agreed can now see your name.')).toBeInTheDocument()
    expect(callsTo('profiles')[0]?.args[1]?.[0]).toEqual({ networking_opt_in: true })
  })

  it('downloads the export as a dated JSON file', async () => {
    const createObjectURL = vi.fn(() => 'blob:export')
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toMatch(/^welcome-newbie-my-data-\d{4}-\d{2}-\d{2}\.json$/)
      expect(this.href).toBe('blob:export')
    })
    await userEvent.click(screen.getByRole('button', { name: 'Download my data' }))

    expect(await screen.findByText('Your data file has been downloaded.')).toBeInTheDocument()
    expect(callsTo('export_my_data')).toHaveLength(1)
    expect(click).toHaveBeenCalledOnce()
  })

  it('deletes the account only after the confirmation word is typed (TC-16)', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    const word = screen.getByLabelText('To confirm, type DELETE')
    expect(word).toHaveFocus()

    await userEvent.type(word, 'DELET')
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account permanently' }))
    expect(screen.getByText('Type DELETE to confirm.')).toBeInTheDocument()
    expect(callsTo('delete_my_account')).toHaveLength(0)

    await userEvent.type(word, 'e')
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account permanently' }))
    expect(await screen.findByText('Your account and data have been deleted.')).toBeInTheDocument()
    expect(callsTo('delete_my_account')).toHaveLength(1)
    expect(signOut).toHaveBeenCalledOnce()
  })

  it('cancel closes the confirmation without deleting', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    await userEvent.click(within(screen.getByRole('region', { name: 'Your data' })).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('To confirm, type DELETE')).not.toBeInTheDocument()
    expect(callsTo('delete_my_account')).toHaveLength(0)
  })
})

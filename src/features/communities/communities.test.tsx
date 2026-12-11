import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from '@supabase/supabase-js'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession, type Profile } from '../../state/session'
import { useUi } from '../../state/ui'
import { fake } from '../events/testSupabase'
import CommunitiesPage from './CommunitiesPage'
import CommunityPage from './CommunityPage'

vi.mock('../../shared/supabase', async () => (await import('../events/testSupabase')).mockModule)
// Full page renders with userEvent can exceed the 5 s default on a loaded machine.
vi.setConfig({ testTimeout: 20_000 })

const group = {
  id: 'g1',
  slug: 'vasteras-newcomers',
  name: 'Västerås newcomers',
  description: 'Ask practical questions.',
  kind: 'community',
  municipality_id: 'vasteras',
  situations: [],
  hidden: false,
}

beforeEach(() => {
  fake.reset()
  useUi.setState({ lang: 'en' })
  fake.results.communities = { data: [group], error: null }
  fake.rpc.community_member_counts = { data: [{ community_id: 'g1', members: 3 }], error: null }
})

const at = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/groups" element={<CommunitiesPage />} />
        <Route path="/groups/:slug" element={<CommunityPage />} />
      </Routes>
    </MemoryRouter>,
  )

describe('groups', () => {
  it('asks guests to sign in before joining, and hides posts', async () => {
    useSession.setState({ user: null, role: 'guest', loading: false, profile: null })
    at('/groups')
    const link = await screen.findByRole('link', { name: /Sign in to join/ })
    expect(link).toHaveAttribute('href', `/sign-in?next=${encodeURIComponent('/groups/vasteras-newcomers')}`)
    expect(screen.getByText('3 members')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Join group/ })).not.toBeInTheDocument()
  })

  it('lets a member-to-be join, then shows the post form', async () => {
    useSession.setState({ user: { id: 'u1' } as User, role: 'user', loading: false, profile: { id: 'u1', situation: 'family', municipality_id: 'vasteras' } as Profile })
    fake.results.community_memberships = { data: [], error: null }
    fake.results.community_posts = { data: [], error: null }
    at('/groups/vasteras-newcomers')
    expect(await screen.findByText('Join to read and write posts')).toBeInTheDocument()

    fake.results['community_memberships.insert'] = { data: null, error: null }
    const joinButtons = screen.getAllByRole('button', { name: /Join group/ })
    fake.results.community_memberships = { data: [{ community_id: 'g1' }], error: null }
    await userEvent.click(joinButtons[0] as HTMLElement)
    const insert = fake.on('community_memberships').find((c) => c.method === 'insert')
    expect(insert?.args[0]).toEqual({ community_id: 'g1', user_id: 'u1' })
    expect(await screen.findByLabelText('Write a post')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Leave group/ })).toBeInTheDocument()
  })
})

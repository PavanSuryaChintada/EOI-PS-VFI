import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession } from '../../state/session'
import { fake, ok } from './fakeSupabase'
import InfoItemPage from './InfoItemPage'

vi.mock('../../shared/supabase', async () => (await import('./fakeSupabase')).module)

const today = new Date().toISOString().slice(0, 10)
const ITEM = {
  id: 'i1',
  area_id: 'children_school',
  title: { en: 'Apply for preschool in Västerås' },
  summary: { en: 'Children from age 1 can go to preschool.' },
  steps: { en: ['Open the municipality page.', 'Apply online.'] },
  kind: 'official',
  info_areas: { title: { en: 'Children and school' } },
  info_item_sources: [
    { sort: 0, info_sources: { id: 's1', title: 'Preschool', publisher: 'Västerås stad', url: 'https://www.vasteras.se/forskola', kind: 'official', last_checked: today } },
    { sort: 1, info_sources: { id: 's2', title: 'School choice', publisher: 'Skolverket', url: 'https://www.skolverket.se/val', kind: 'official', last_checked: '2026-01-05' } },
  ],
}

beforeEach(() => {
  fake.reset((target) => {
    if (target === 'info_items') return ok(ITEM)
    if (target === 'app_settings') return ok({ value: 90 })
    return ok([])
  })
  useSession.setState({ session: null, user: null, profile: null, role: 'guest', loading: false })
  render(
    <MemoryRouter initialEntries={['/info/children_school/preschool']}>
      <Routes>
        <Route path="/info/:areaId/:slug" element={<InfoItemPage />} />
      </Routes>
    </MemoryRouter>,
  )
})

describe('InfoItemPage', () => {
  it('shows source name, publisher, URL, last-checked date and the Official label (TC-04)', async () => {
    expect(await screen.findByRole('heading', { level: 1, name: 'Apply for preschool in Västerås' })).toBeInTheDocument()
    expect(screen.getByText('Official')).toBeInTheDocument()
    expect(screen.getByText('Last checked: 5 Jan 2026')).toBeInTheDocument()
    const links = within(screen.getByRole('region', { name: 'Official links' }))
    const official = links.getByRole('link', { name: /^Preschool/ })
    expect(official).toHaveTextContent('Preschool (opens in a new tab)')
    expect(official).toHaveAttribute('href', 'https://www.vasteras.se/forskola')
    expect(official).toHaveAttribute('rel', 'noopener noreferrer')
    expect(links.getByRole('link', { name: 'Västerås stad' })).toBeInTheDocument()
    expect(screen.getByText('Check if this applies to you on the official page. Rules depend on your situation.')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(expect.arrayContaining(['Open the municipality page.', 'Apply online.']))
  })

  it('warns only on the source older than the threshold (TC-05)', async () => {
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByText('May be out of date')).toHaveLength(1)
    expect(screen.getByText('Last checked more than 90 days ago. Check the official page before you act.')).toBeInTheDocument()
  })

  it('asks a guest to sign in before saving, without writing anything', async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Save this page' }))
    expect(screen.getByText('Sign in to save pages and report issues.')).toBeInTheDocument()
    expect(fake.calls.some((c) => c.target === 'saved_items')).toBe(false)
  })
})

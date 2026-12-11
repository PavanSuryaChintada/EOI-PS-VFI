import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fake, ok } from '../info/fakeSupabase'
import { useUi } from '../../state/ui'
import AccessibilityPage from './AccessibilityPage'
import ContactPage from './ContactPage'
import NotFoundPage from './NotFoundPage'
import PrivacyPage from './PrivacyPage'
import SourcesPolicyPage from './SourcesPolicyPage'
import TermsPage from './TermsPage'

vi.mock('../../shared/supabase', async () => (await import('../info/fakeSupabase')).module)

const show = (page: React.ReactElement) => render(<MemoryRouter>{page}</MemoryRouter>)

beforeEach(() => {
  useUi.setState({ lang: 'en' })
  fake.reset((target) => (target === 'app_settings' ? ok({ value: 60 }) : ok(null)))
})

describe('static pages', () => {
  it.each([
    ['Accessibility statement', <AccessibilityPage />],
    ['Privacy notice', <PrivacyPage />],
    ['Terms of use', <TermsPage />],
    ['Sources and last-checked policy', <SourcesPolicyPage />],
    ['Contact', <ContactPage />],
  ])('%s: one h1, last updated date, and an anchor for every section', (title, page) => {
    show(page)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByText('Last updated: 11 Dec 2026')).toBeInTheDocument()
    const sections = screen.getAllByRole('region')
    expect(sections.length).toBeGreaterThan(2)
    for (const s of sections) expect(screen.getByRole('link', { name: s.querySelector('h2')?.textContent ?? '' })).toHaveAttribute('href', `#${s.id}`)
  })

  it('accessibility statement says "aims to meet", not that it complies', () => {
    show(<AccessibilityPage />)
    expect(screen.getByText(/aims to meet the Web Content Accessibility Guidelines \(WCAG\) 2\.2 at level AA/)).toBeInTheDocument()
  })

  it('sources policy shows the stale threshold set by administrators', async () => {
    show(<SourcesPolicyPage />)
    expect(await screen.findByText(/more than 60 days/)).toBeInTheDocument()
  })

  it('privacy notice is translated', () => {
    useUi.setState({ lang: 'sv' })
    show(<PrivacyPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Integritetsmeddelande' })).toBeInTheDocument()
  })

  it('not found page links home, information and events', () => {
    show(<NotFoundPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Information' })).toHaveAttribute('href', '/info')
    expect(screen.getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/events')
  })
})

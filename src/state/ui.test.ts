import { describe, expect, it } from 'vitest'
import { DEFAULT_READING, applyUiToDocument, useUi } from './ui'

describe('useUi', () => {
  it('mirrors language and reading options onto <html>', () => {
    useUi.getState().setLang('hi')
    useUi.getState().setReading({ textSize: 2, lineSpacing: 1, highContrast: true, reduceMotion: true })
    const html = document.documentElement
    expect(html.lang).toBe('hi')
    expect(html.dataset).toMatchObject({ textSize: '2', lineSpacing: '1', contrast: 'high', motion: 'reduce' })

    useUi.getState().resetReading()
    expect(html.dataset.contrast).toBeUndefined()
    expect(html.dataset.motion).toBeUndefined()
    expect(html.dataset.textSize).toBe('0')
    useUi.getState().setLang('en')
  })

  it('persists choices in localStorage', () => {
    useUi.getState().setReading({ textSize: 1 })
    const saved = JSON.parse(localStorage.getItem('wn-ui') ?? '{}') as { state: Record<string, unknown> }
    expect(saved.state).toMatchObject({ textSize: 1 })
    useUi.getState().resetReading()
  })

  it('applyUiToDocument works on any element', () => {
    const el = document.createElement('div')
    applyUiToDocument({ lang: 'sv', ...DEFAULT_READING }, el)
    expect(el.lang).toBe('sv')
    expect(el.dataset.contrast).toBeUndefined()
  })
})

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Lang } from '../shared/i18n'

export type ReadingOptions = {
  textSize: 0 | 1 | 2
  lineSpacing: 0 | 1
  highContrast: boolean
  reduceMotion: boolean
}

export type UiState = ReadingOptions & {
  lang: Lang
  setLang: (lang: Lang) => void
  setReading: (patch: Partial<ReadingOptions>) => void
  resetReading: () => void
}

export const DEFAULT_READING: ReadingOptions = { textSize: 0, lineSpacing: 0, highContrast: false, reduceMotion: false }

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      lang: 'en',
      ...DEFAULT_READING,
      setLang: (lang) => set({ lang }),
      setReading: (patch) => set(patch),
      resetReading: () => set(DEFAULT_READING),
    }),
    { name: 'wn-ui' },
  ),
)

/** Mirrors language and reading options onto <html> so CSS (tokens.css, base.css) can react. */
export function applyUiToDocument(s: Pick<UiState, 'lang'> & ReadingOptions, root: HTMLElement = document.documentElement): void {
  root.lang = s.lang
  root.dataset.textSize = String(s.textSize)
  root.dataset.lineSpacing = String(s.lineSpacing)
  if (s.highContrast) root.dataset.contrast = 'high'
  else delete root.dataset.contrast
  if (s.reduceMotion) root.dataset.motion = 'reduce'
  else delete root.dataset.motion
}

if (typeof document !== 'undefined') {
  applyUiToDocument(useUi.getState())
  useUi.subscribe((s) => applyUiToDocument(s))
}

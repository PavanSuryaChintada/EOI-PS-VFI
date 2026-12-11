import type { ReactNode } from 'react'
import { formatDate } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { Breadcrumbs, PageHeader } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { OnThisPage } from './OnThisPage'
import { strings } from './strings'

/** The date these pages were last reviewed. Change it when the text changes. */
const LAST_UPDATED = '2026-12-11'

export type TextBlock = { title: string; body?: readonly string[]; list?: readonly string[]; after?: readonly string[] }

/**
 * Long-form trust page: title band with "Last updated", an "On this page" list of anchors,
 * then one h2 section per block. `extra[id]` adds links or widgets at the end of a section;
 * `vars` fills {placeholders} in the text.
 */
export function StaticPage({
  page,
  extra = {},
  vars = {},
}: {
  page: { title: string; lede: string; sections: Record<string, TextBlock> }
  extra?: Record<string, ReactNode>
  vars?: Record<string, string | number>
}) {
  const t = useStrings(strings)
  const lang = useUi((s) => s.lang)
  const sections = Object.entries(page.sections)
  const text = (s: string) => fmt(s, vars)
  const paragraphs = (lines: readonly string[] = []) => lines.map((line) => <p key={line}>{text(line)}</p>)

  return (
    <>
      <Breadcrumbs items={[{ label: page.title }]} />
      <PageHeader title={page.title} lede={page.lede} meta={fmt(t.lastUpdated, { date: formatDate(LAST_UPDATED, lang) })} />
      <div className="split split--aside-left">
        <OnThisPage items={sections.map(([id, s]) => ({ id, label: s.title }))} />
        <div className="prose">
          {sections.map(([id, s]) => (
            <section key={id} id={id} aria-labelledby={`${id}-title`}>
              <h2 id={`${id}-title`}>{s.title}</h2>
              {paragraphs(s.body)}
              {s.list && (
                <ul>
                  {s.list.map((line) => (
                    <li key={line}>{text(line)}</li>
                  ))}
                </ul>
              )}
              {paragraphs(s.after)}
              {extra[id]}
            </section>
          ))}
        </div>
      </div>
    </>
  )
}

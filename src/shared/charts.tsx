import { useId, type CSSProperties } from 'react'

/* Accessible SVG/HTML charts (dataviz skill): one axis, thin marks with 4px rounded data ends on the baseline,
   recessive grid, text in text colours, a tooltip on every mark (<title>) and a data table for every chart. */

export type Datum = { label: string; value: number; color?: string }

type Common = { title: string; caption?: string; tableLabel: string; valueLabel: string }

function DataTable({ id, rows, labelHead, valueHead, summary }: { id: string; rows: Datum[]; labelHead: string; valueHead: string; summary: string }) {
  return (
    <details className="chart__table">
      <summary>{summary}</summary>
      <table id={id}>
        <thead>
          <tr>
            <th scope="col">{labelHead}</th>
            <th scope="col">{valueHead}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.value.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

/** Vertical columns over time (one series). Direct label on the highest and the latest value only. */
export function ColumnChart({ title, caption, data, tableLabel, valueLabel, periodLabel, color = 'var(--color-primary)' }: Common & { data: Datum[]; periodLabel: string; color?: string }) {
  const id = useId()
  const W = 560
  const H = 200
  const pad = { top: 22, right: 8, bottom: 28, left: 8 }
  const max = Math.max(1, ...data.map((d) => d.value))
  const step = (W - pad.left - pad.right) / Math.max(1, data.length)
  const barW = Math.max(6, Math.min(36, step - 6))
  const y = (v: number) => pad.top + (H - pad.top - pad.bottom) * (1 - v / max)
  const peak = data.reduce((best, d, i) => (d.value > (data[best]?.value ?? -1) ? i : best), 0)
  return (
    <figure className="chart" aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`} className="chart__title">
        {title}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${caption ?? ''}`} className="chart__svg">
        <line x1={pad.left} x2={W - pad.right} y1={H - pad.bottom} y2={H - pad.bottom} className="chart__axis" />
        {data.map((d, i) => {
          const x = pad.left + i * step + (step - barW) / 2
          const top = y(d.value)
          const h = H - pad.bottom - top
          const showLabel = i === peak || i === data.length - 1
          return (
            <g key={d.label} className="chart__mark" tabIndex={0} aria-label={`${d.label}: ${d.value}`}>
              <title>{`${d.label}: ${d.value.toLocaleString()} ${valueLabel}`}</title>
              <rect x={x - 2} y={pad.top} width={barW + 4} height={H - pad.top - pad.bottom} className="chart__hit" />
              {h > 0 && <path d={roundedTop(x, top, barW, h, Math.min(4, barW / 2, h))} fill={color} />}
              {showLabel && d.value > 0 && (
                <text x={x + barW / 2} y={top - 6} textAnchor="middle" className="chart__value">
                  {d.value.toLocaleString()}
                </text>
              )}
              {(i % 2 === data.length % 2 || data.length <= 8) && (
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" className="chart__tick">
                  {d.label}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {caption && <p className="chart__caption">{caption}</p>}
      <DataTable id={`${id}-d`} rows={data} labelHead={periodLabel} valueHead={valueLabel} summary={tableLabel} />
    </figure>
  )
}

function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

/** Horizontal bars with the label and value always written out (identity never by colour alone). */
export function BarList({ title, caption, data, tableLabel, valueLabel, labelHead, total }: Common & { data: Datum[]; labelHead: string; total?: number }) {
  const id = useId()
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <figure className="chart" aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`} className="chart__title">
        {title}
      </figcaption>
      <ul className="barlist">
        {data.map((d) => (
          <li key={d.label} title={`${d.label}: ${d.value.toLocaleString()} ${valueLabel}`}>
            <span className="barlist__label">{d.label}</span>
            <span className="barlist__track" aria-hidden>
              <span className="barlist__bar" style={{ width: `${(d.value / max) * 100}%`, background: d.color ?? 'var(--color-primary)' } as CSSProperties} />
            </span>
            <span className="barlist__value">
              {d.value.toLocaleString()}
              {total ? <span className="barlist__share"> · {Math.round((d.value / total) * 100)}%</span> : null}
            </span>
          </li>
        ))}
      </ul>
      {caption && <p className="chart__caption">{caption}</p>}
      <DataTable id={`${id}-d`} rows={data} labelHead={labelHead} valueHead={valueLabel} summary={tableLabel} />
    </figure>
  )
}

/** Stages from the first to the last, each with its share of the first stage and of the previous stage. */
export function Funnel({ title, caption, data, tableLabel, valueLabel, labelHead, ofPrevious }: Common & { data: Datum[]; labelHead: string; ofPrevious: string }) {
  const id = useId()
  const first = Math.max(1, data[0]?.value ?? 1)
  return (
    <figure className="chart" aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`} className="chart__title">
        {title}
      </figcaption>
      <ol className="funnel">
        {data.map((d, i) => {
          const prev = i > 0 ? data[i - 1]?.value ?? 0 : 0
          return (
            <li key={d.label} title={`${d.label}: ${d.value.toLocaleString()}`}>
              <span className="funnel__label">{d.label}</span>
              <span className="funnel__track" aria-hidden>
                <span className="funnel__bar" style={{ width: `${(d.value / first) * 100}%` }} />
              </span>
              <span className="funnel__value">
                {d.value.toLocaleString()} <span className="barlist__share">· {Math.round((d.value / first) * 100)}%</span>
                {i > 0 && prev > 0 && (
                  <span className="funnel__step">
                    {Math.round((d.value / prev) * 100)}% {ofPrevious}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ol>
      {caption && <p className="chart__caption">{caption}</p>}
      <DataTable id={`${id}-d`} rows={data} labelHead={labelHead} valueHead={valueLabel} summary={tableLabel} />
    </figure>
  )
}

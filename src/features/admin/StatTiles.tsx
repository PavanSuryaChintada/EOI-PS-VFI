export type Tile = { tag?: string; label: string; note: string; value: string | null }

/** KPI tiles (.stat-grid): optional measure tag, big navy number, label, one-line explanation. */
export function StatTiles({ tiles, noData }: { tiles: Tile[]; noData: string }) {
  return (
    <ul className="stat-grid">
      {tiles.map((tile) => (
        <li key={tile.label}>
          {tile.tag && <span className="stat__tag">{tile.tag}</span>}
          <span className={tile.value === null ? 'stat__value stat__value--empty' : 'stat__value'}>{tile.value ?? noData}</span>
          <span className="stat__label">{tile.label}</span>
          <span className="stat__note">{tile.note}</span>
        </li>
      ))}
    </ul>
  )
}

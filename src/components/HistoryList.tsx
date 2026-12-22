import type { HistoryEntry } from '../lib/history.ts'

interface Props {
  entries: HistoryEntry[]
  onOpen: (entry: HistoryEntry) => void
  onClear: () => void
}

export function HistoryList({ entries, onOpen, onClear }: Props) {
  if (entries.length === 0) return null
  return (
    <section className="history">
      <header className="history__header">
        <h2>Ostatnie analizy</h2>
        <button type="button" className="button button--quiet" onClick={onClear}>
          Wyczyść
        </button>
      </header>
      <p className="muted">Zapisane tylko w tej przeglądarce.</p>
      <ul>
        {entries.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              className="history__item"
              onClick={() => {
                onOpen(entry)
              }}
            >
              <span>{entry.analysis.document.title ?? entry.analysis.document.fileName}</span>
              <time dateTime={entry.createdAt} className="muted">
                {new Date(entry.createdAt).toLocaleString('pl-PL', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </time>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

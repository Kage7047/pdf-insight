import type { ReactNode } from 'react'
import type { HistoryEntry } from '../lib/history.ts'

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('pl-PL', { dateStyle: 'long' })
const formatAmount = (value: number, currency: string) =>
  `${value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

function Tags({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="muted">Brak w dokumencie</p>
  return (
    <ul className="tags">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function Rows({ rows }: { rows: { label: string; context: string }[] }) {
  if (rows.length === 0) return <p className="muted">Brak w dokumencie</p>
  return (
    <ul className="rows">
      {rows.map(({ label, context }, index) => (
        <li key={index}>
          <strong>{label}</strong>
          <span>{context}</span>
        </li>
      ))}
    </ul>
  )
}

function downloadJson(json: string, pdfName: string) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${pdfName.replace(/\.pdf$/i, '')}.json`
  link.click()
  URL.revokeObjectURL(url)
}

export function ResultView({ entry }: { entry: HistoryEntry }) {
  const { analysis, pagesWithoutText } = entry
  const { document: info } = analysis
  const json = JSON.stringify(analysis, null, 2)

  return (
    <article className="result">
      <header className="result__header">
        <div>
          <p className="muted">
            {info.fileName} · stron: {info.pages} · język: {info.language} · typ: {info.type}
          </p>
          <h2>{info.title ?? 'Dokument bez tytułu'}</h2>
          {info.date && <p>Data dokumentu: {formatDate(info.date)}</p>}
        </div>
        <button
          type="button"
          className="button"
          onClick={() => {
            downloadJson(json, info.fileName)
          }}
        >
          Pobierz .json
        </button>
      </header>

      {pagesWithoutText.length > 0 && (
        <p className="notice">
          Strony bez warstwy tekstowej (skany) nie zostały przeanalizowane:{' '}
          {pagesWithoutText.join(', ')}.
        </p>
      )}

      <Section title="Podsumowanie">
        <p>{analysis.summary}</p>
      </Section>
      <Section title="Najważniejsze punkty">
        <ul>
          {analysis.keyPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </Section>
      <div className="grid">
        <Section title="Organizacje">
          <Tags items={analysis.entities.organizations} />
        </Section>
        <Section title="Osoby">
          <Tags items={analysis.entities.people} />
        </Section>
        <Section title="Kwoty">
          <Rows
            rows={analysis.amounts.map((amount) => ({
              label: formatAmount(amount.value, amount.currency),
              context: amount.context,
            }))}
          />
        </Section>
        <Section title="Daty">
          <Rows
            rows={analysis.dates.map((item) => ({
              label: formatDate(item.date),
              context: item.context,
            }))}
          />
        </Section>
      </div>
      <Section title="Słowa kluczowe">
        <Tags items={analysis.keywords} />
      </Section>
      <details className="card">
        <summary>Podgląd JSON</summary>
        <pre tabIndex={0}>{json}</pre>
      </details>
    </article>
  )
}

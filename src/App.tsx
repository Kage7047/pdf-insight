import { useState } from 'react'
import { analyze } from './api/analyze.ts'
import { HistoryList } from './components/HistoryList.tsx'
import { ResultView } from './components/ResultView.tsx'
import { UploadZone } from './components/UploadZone.tsx'
import { toMessage } from './lib/errors.ts'
import { loadHistory, saveHistory, type HistoryEntry } from './lib/history.ts'

type State =
  | { status: 'empty' }
  | { status: 'loading'; step: string }
  | { status: 'error'; message: string; file: File }
  | { status: 'done'; entry: HistoryEntry }

export function App() {
  const [state, setState] = useState<State>({ status: 'empty' })
  const [history, setHistory] = useState(loadHistory)

  const handleFile = async (file: File) => {
    try {
      setState({ status: 'loading', step: 'Odczytuję tekst z pliku…' })
      const { readPdf } = await import('./lib/pdf.ts') // pdf.js is large, so it loads on first use
      const { text, pages, pagesWithoutText } = await readPdf(file)
      setState({ status: 'loading', step: 'Analizuję dokument. Zwykle trwa to do minuty…' })
      const entry: HistoryEntry = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        pagesWithoutText,
        analysis: await analyze({ fileName: file.name, pages, text }),
      }
      setHistory(saveHistory([entry, ...history]))
      setState({ status: 'done', entry })
    } catch (error) {
      setState({ status: 'error', message: toMessage(error), file })
    }
  }

  return (
    <main>
      <header className="hero">
        <h1>PDF Insight</h1>
        <p>Wgraj PDF, a dostaniesz krótkie podsumowanie i uporządkowane dane JSON.</p>
      </header>

      {state.status !== 'loading' && <UploadZone onFile={(file) => void handleFile(file)} />}

      <div aria-live="polite">
        {state.status === 'empty' && (
          <p className="placeholder">Tu pojawi się wynik. Zacznij od wgrania dokumentu.</p>
        )}
        {state.status === 'loading' && (
          <p className="loading">
            <span className="spinner" aria-hidden="true" />
            {state.step}
          </p>
        )}
        {state.status === 'error' && (
          <div className="error" role="alert">
            <p>{state.message}</p>
            <button type="button" className="button" onClick={() => void handleFile(state.file)}>
              Spróbuj ponownie
            </button>
          </div>
        )}
      </div>
      {state.status === 'done' && <ResultView entry={state.entry} />}

      {state.status !== 'loading' && (
        <HistoryList
          entries={history}
          onOpen={(entry) => {
            setState({ status: 'done', entry })
            window.scrollTo({ top: 0 })
          }}
          onClear={() => {
            setHistory(saveHistory([]))
          }}
        />
      )}
    </main>
  )
}

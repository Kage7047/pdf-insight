import { useRef, useState, type DragEvent } from 'react'

export function UploadZone({ onFile }: { onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [isOver, setIsOver] = useState(false)

  const handleDrop = (event: DragEvent) => {
    event.preventDefault()
    setIsOver(false)
    const file = event.dataTransfer.files[0]
    if (file) onFile(file)
  }

  return (
    <div
      className={isOver ? 'upload upload--over' : 'upload'}
      onDragOver={(event) => {
        event.preventDefault()
        setIsOver(true)
      }}
      onDragLeave={() => {
        setIsOver(false)
      }}
      onDrop={handleDrop}
    >
      <p className="upload__title">Przeciągnij plik PDF tutaj</p>
      <button type="button" className="button" onClick={() => input.current?.click()}>
        Wybierz plik
      </button>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = '' // lets the user pick the same file again
          if (file) onFile(file)
        }}
      />
      <p className="muted">Tylko PDF z warstwą tekstową, maks. 10 MB</p>
      <p className="notice">
        Tekst z pliku jest wysyłany do API AI (Cloudflare Workers AI). Nie wgrywaj dokumentów,
        których nie możesz udostępnić.
      </p>
    </div>
  )
}

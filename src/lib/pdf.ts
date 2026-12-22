import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
// Vite adds the /pdf-insight/ base path to this URL, so the worker also loads on GitHub Pages.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { AppError } from './errors.ts'

GlobalWorkerOptions.workerSrc = workerUrl

export const MAX_FILE_SIZE = 10 * 1024 * 1024

export interface PdfText {
  text: string
  pages: number
  /** Numbers of pages without a text layer (scans). */
  pagesWithoutText: number[]
}

export async function readPdf(file: File): Promise<PdfText> {
  if (file.size > MAX_FILE_SIZE) throw new AppError('file_too_large')
  const data = new Uint8Array(await file.arrayBuffer())
  // The extension and MIME type can be wrong; the file signature is not.
  if (!new TextDecoder().decode(data.slice(0, 1024)).includes('%PDF-')) {
    throw new AppError('not_a_pdf')
  }

  const task = getDocument({ data })
  try {
    const pdf = await task.promise
    const texts: string[] = []
    for (let number = 1; number <= pdf.numPages; number++) {
      const content = await (await pdf.getPage(number)).getTextContent()
      texts.push(
        content.items
          .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
          .join('')
          .trim(),
      )
    }
    const text = texts.filter(Boolean).join('\n\n')
    if (!text) throw new AppError('no_text')
    return {
      text,
      pages: pdf.numPages,
      pagesWithoutText: texts.flatMap((pageText, index) => (pageText ? [] : [index + 1])),
    }
  } catch (error) {
    if (error instanceof AppError) throw error
    const isLocked = error instanceof Error && error.name === 'PasswordException'
    throw new AppError(isLocked ? 'password' : 'broken_pdf')
  } finally {
    await task.destroy()
  }
}

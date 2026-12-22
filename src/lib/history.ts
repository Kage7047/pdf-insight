import { z } from 'zod'
import { analysisSchema } from './schema.ts'

const KEY = 'pdf-insight:history'
const LIMIT = 10

const entrySchema = z.object({
  id: z.string(),
  createdAt: z.iso.datetime(),
  pagesWithoutText: z.array(z.number()),
  analysis: analysisSchema,
})
export type HistoryEntry = z.infer<typeof entrySchema>

export function loadHistory(): HistoryEntry[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return z.array(entrySchema).safeParse(stored).data ?? []
  } catch {
    return []
  }
}

export function saveHistory(entries: HistoryEntry[]): HistoryEntry[] {
  const kept = entries.slice(0, LIMIT)
  try {
    localStorage.setItem(KEY, JSON.stringify(kept))
  } catch {
    // Storage can be full or blocked. The history then lasts until the tab is closed.
  }
  return kept
}

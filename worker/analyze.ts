import { z } from 'zod'
import { splitText } from '../src/lib/chunk.ts'
import { keepGrounded } from '../src/lib/ground.ts'
import { mergeAnalyses } from '../src/lib/merge.ts'
import {
  modelAnalysisSchema,
  type Analysis,
  type AnalyzeRequest,
  type ModelAnalysis,
} from '../src/lib/schema.ts'
import { MERGE_INSTRUCTION, SYSTEM_PROMPT, wrapDocument } from './prompt.ts'

export type RunModel = (system: string, user: string, jsonSchema: object) => Promise<string>

export class InvalidAiResponseError extends Error {}

const CHUNK_LENGTH = 50_000
const ATTEMPTS = 2 // the brief: one retry, then an error message
const jsonSchema = z.toJSONSchema(modelAnalysisSchema)

export function parseModelOutput(raw: string): ModelAnalysis | null {
  try {
    // Some models wrap JSON in a Markdown fence or add a sentence before it.
    const text = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)
    // The model likes narrow spaces and non-breaking hyphens, which break searching and copying.
    const json: unknown = JSON.parse(text.replace(/[\u00a0\u202f]/g, ' ').replace(/\u2011/g, '-'))
    return modelAnalysisSchema.safeParse(json).data ?? null
  } catch {
    return null
  }
}

async function askModel(run: RunModel, user: string): Promise<ModelAnalysis> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const result = parseModelOutput(await run(SYSTEM_PROMPT, user, jsonSchema))
    if (result) return result
  }
  throw new InvalidAiResponseError()
}

export async function analyzeDocument(run: RunModel, request: AnalyzeRequest): Promise<Analysis> {
  const parts = await Promise.all(
    splitText(request.text, CHUNK_LENGTH).map((chunk) => askModel(run, wrapDocument(chunk))),
  )
  const [first] = parts
  if (!first) throw new InvalidAiResponseError()

  let result = first
  if (parts.length > 1) {
    const notes = parts.map(({ type, title, date, summary, keyPoints }) => ({
      type,
      title,
      date,
      summary,
      keyPoints,
    }))
    const overview = await askModel(
      run,
      `${MERGE_INSTRUCTION}\n${wrapDocument(JSON.stringify(notes))}`,
    )
    result = mergeAnalyses(parts, overview)
  }

  const { language, type, title, date, summary, ...rest } = keepGrounded(result, request.text)
  return {
    document: { fileName: request.fileName, pages: request.pages, language, type, title, date },
    summary: summary.join(' '),
    ...rest,
  }
}

import { AppError } from '../lib/errors.ts'
import {
  analysisSchema,
  apiErrorSchema,
  MAX_TEXT_LENGTH,
  type Analysis,
  type AnalyzeRequest,
} from '../lib/schema.ts'

export async function analyze(request: AnalyzeRequest): Promise<Analysis> {
  if (request.text.length > MAX_TEXT_LENGTH) throw new AppError('too_large')

  let response: Response
  let body: unknown
  try {
    response = await fetch(`${import.meta.env.VITE_API_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
    body = await response.json()
  } catch {
    throw new AppError('network')
  }

  if (!response.ok) {
    throw new AppError(apiErrorSchema.safeParse(body).data?.error ?? 'ai_unavailable')
  }
  const result = analysisSchema.safeParse(body)
  if (!result.success) throw new AppError('invalid_ai_response')
  return result.data
}

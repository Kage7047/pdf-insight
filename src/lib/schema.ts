import { z } from 'zod'

export const DOCUMENT_TYPES = ['faktura', 'umowa', 'oferta', 'raport', 'inne'] as const

const text = z.string().trim().min(1)
const isoDate = z.iso.date()
const currencies = new Set(Intl.supportedValuesOf('currency'))
const currency = z
  .string()
  .regex(/^[A-Z]{3}$/)
  .refine((code) => currencies.has(code), 'Not an ISO 4217 code')

const entities = z.object({ organizations: z.array(text), people: z.array(text) })
const amounts = z.array(
  z.object({
    value: z.number(),
    currency,
    context: text,
  }),
)
const dates = z.array(z.object({ date: isoDate, context: text }))

/** What the model returns. The summary is a list, so "3-5 sentences" can be checked. */
export const modelAnalysisSchema = z.object({
  language: z.string().regex(/^[a-z]{2}$/),
  type: z.enum(DOCUMENT_TYPES),
  title: text.nullable(),
  date: isoDate.nullable(),
  summary: z.array(text).min(3).max(5),
  keyPoints: z.array(text).min(3).max(7),
  entities,
  amounts,
  dates,
  keywords: z.array(text),
})

/** The public result format from section 04 of the brief. */
export const analysisSchema = z.object({
  document: z.object({
    fileName: text,
    pages: z.number().int().positive(),
    language: z.string().regex(/^[a-z]{2}$/),
    type: z.enum(DOCUMENT_TYPES),
    title: text.nullable(),
    date: isoDate.nullable(),
  }),
  summary: text,
  keyPoints: z.array(text).min(3).max(7),
  entities,
  amounts,
  dates,
  keywords: z.array(text),
})

export const MAX_TEXT_LENGTH = 200_000

export const analyzeRequestSchema = z.object({
  fileName: text.max(255),
  pages: z.number().int().positive(),
  text: text.max(MAX_TEXT_LENGTH),
})

export const ERROR_CODES = [
  'bad_request',
  'forbidden_origin',
  'too_large',
  'rate_limited',
  'quota_exceeded',
  'invalid_ai_response',
  'ai_unavailable',
] as const
export const apiErrorSchema = z.object({ error: z.enum(ERROR_CODES) })

export type ModelAnalysis = z.infer<typeof modelAnalysisSchema>
export type Analysis = z.infer<typeof analysisSchema>
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>
export type ErrorCode = (typeof ERROR_CODES)[number]

import { analyzeRequestSchema, MAX_TEXT_LENGTH, type ErrorCode } from '../src/lib/schema.ts'
import { analyzeDocument, InvalidAiResponseError, type RunModel } from './analyze.ts'

interface Env {
  AI: Ai
  RATE_LIMITER: RateLimit
  ALLOWED_ORIGIN: string
  MODEL: string
}

const MAX_BODY_LENGTH = MAX_TEXT_LENGTH * 2 // JSON escaping makes the body longer than the text

function createModelRunner(env: Env): RunModel {
  return async (system, user, jsonSchema) => {
    const output: unknown = await env.AI.run(env.MODEL as keyof AiModels, {
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: { type: 'json_schema', json_schema: jsonSchema },
      temperature: 0,
      max_tokens: 6000,
    })
    return readModelText(output)
  }
}

/** Workers AI models answer either as { response } or in the OpenAI format with choices. */
export function readModelText(output: unknown): string {
  const { response, choices } = output as {
    response?: unknown
    choices?: { message?: { content?: string | null } }[]
  }
  const content = response ?? choices?.[0]?.message?.content ?? ''
  return typeof content === 'string' ? content : JSON.stringify(content)
}

async function handleAnalyze(request: Request, env: Env): Promise<Response> {
  const fail = (error: ErrorCode, status: number) => Response.json({ error }, { status })

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
  if (!(await env.RATE_LIMITER.limit({ key: ip })).success) return fail('rate_limited', 429)

  if (Number(request.headers.get('Content-Length')) > MAX_BODY_LENGTH) return fail('too_large', 413)
  const body = await request.text()
  if (body.length > MAX_BODY_LENGTH) return fail('too_large', 413)

  let json: unknown
  try {
    json = JSON.parse(body)
  } catch {
    return fail('bad_request', 400)
  }
  const parsed = analyzeRequestSchema.safeParse(json)
  if (!parsed.success) return fail('bad_request', 400)

  try {
    return Response.json(await analyzeDocument(createModelRunner(env), parsed.data))
  } catch (error) {
    if (error instanceof InvalidAiResponseError) return fail('invalid_ai_response', 502)
    console.error('Workers AI call failed', error)
    const quotaUsed = error instanceof Error && /neurons|4006/i.test(error.message)
    return quotaUsed ? fail('quota_exceeded', 503) : fail('ai_unavailable', 503)
  }
}

export default {
  async fetch(request, env): Promise<Response> {
    if (request.headers.get('Origin') !== env.ALLOWED_ORIGIN) {
      return Response.json({ error: 'forbidden_origin' satisfies ErrorCode }, { status: 403 })
    }

    let response: Response
    if (request.method === 'OPTIONS') {
      response = new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
        },
      })
    } else if (request.method === 'POST' && new URL(request.url).pathname === '/analyze') {
      response = await handleAnalyze(request, env)
    } else {
      response = new Response(null, { status: 404 })
    }
    response.headers.set('Access-Control-Allow-Origin', env.ALLOWED_ORIGIN)
    response.headers.set('Vary', 'Origin')
    return response
  },
} satisfies ExportedHandler<Env>

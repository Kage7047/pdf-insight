import type { ModelAnalysis } from './schema.ts'

const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, ' ')

function dateForms(isoDate: string, language: string): string[] {
  const [year = '', month = '', day = ''] = isoDate.split('-')
  const [m, d] = [String(Number(month)), String(Number(day))]
  const numeric = [
    [day, month],
    [d, m],
    [month, day],
    [m, d],
  ].flatMap(([a, b]) => ['.', '/', '-'].map((separator) => [a, b, year].join(separator)))
  // "20 listopada 2026", "20 November 2026", "November 20, 2026"
  const written = [language, 'en-GB', 'en-US'].map((locale) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' })
      .format(new Date(isoDate))
      .replace(/ r\.$/, ''),
  )
  return [isoDate, ...numeric, ...written].map(normalize)
}

function hasNumber(compactText: string, value: number): boolean {
  const [whole = '', fraction = ''] = String(Math.abs(value)).split('.')
  const digits = Array.from(whole).join("[.,']?") // 184500 also matches 184.500 and 184,500
  const decimals = fraction ? `[.,]${fraction}0*` : '(?:[.,]0+)?'
  return new RegExp(`(?<!\\d)${digits}${decimals}(?!\\d)`).test(compactText)
}

/**
 * Removes dates and amounts that do not appear in the document, because a model can misread or invent them.
 * shortcut: amounts written as "4,2 mln" or in words are removed too; parse them if such documents matter.
 */
export function keepGrounded(analysis: ModelAnalysis, source: string): ModelAnalysis {
  const text = normalize(source)
  const compactText = source.replace(/(?<=\d)\s(?=\d{3}(?!\d))/g, '') // 184 500 -> 184500
  const hasDate = (date: string) =>
    dateForms(date, analysis.language).some((form) => text.includes(form))

  return {
    ...analysis,
    date: analysis.date && hasDate(analysis.date) ? analysis.date : null,
    dates: analysis.dates.filter(({ date }) => hasDate(date)),
    amounts: analysis.amounts.filter(({ value }) => hasNumber(compactText, value)),
  }
}

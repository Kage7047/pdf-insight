import type { ModelAnalysis } from './schema.ts'

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  return [...new Map(items.map((item) => [key(item).toLowerCase(), item])).values()]
}

/**
 * Joins the lists found in each part of a long document. The overview fields (summary, title, type...)
 * come from a separate model call that sees all partial summaries.
 */
export function mergeAnalyses(parts: ModelAnalysis[], overview: ModelAnalysis): ModelAnalysis {
  const same = (value: string) => value
  return {
    ...overview,
    entities: {
      organizations: uniqueBy(
        parts.flatMap((part) => part.entities.organizations),
        same,
      ),
      people: uniqueBy(
        parts.flatMap((part) => part.entities.people),
        same,
      ),
    },
    amounts: uniqueBy(
      parts.flatMap((part) => part.amounts),
      (amount) => `${amount.value}|${amount.currency}|${amount.context}`,
    ),
    dates: uniqueBy(
      parts.flatMap((part) => part.dates),
      (item) => `${item.date}|${item.context}`,
    ),
    keywords: uniqueBy(
      parts.flatMap((part) => part.keywords),
      same,
    ).slice(0, 15),
  }
}

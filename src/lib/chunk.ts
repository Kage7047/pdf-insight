/** Splits text into parts of at most maxLength characters, at a paragraph, line or word break if possible. */
export function splitText(text: string, maxLength: number): string[] {
  const chunks: string[] = []
  let rest = text.trim()
  while (rest.length > maxLength) {
    const head = rest.slice(0, maxLength)
    const cut = ['\n\n', '\n', ' ']
      .map((separator) => head.lastIndexOf(separator))
      .find((index) => index > maxLength / 2)
    const end = cut ?? maxLength
    chunks.push(rest.slice(0, end).trim())
    rest = rest.slice(end).trim()
  }
  if (rest) chunks.push(rest)
  return chunks
}

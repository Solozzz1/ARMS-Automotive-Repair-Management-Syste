import { armsFetch } from '../logging/armsFetch'

/**
 * Reads newline-delimited JSON from a long-lived GET response (JWT-friendly fetch + stream).
 * Calls onRecord for each parsed object; ignores empty lines and malformed JSON lines.
 */
export async function consumeNdjsonStream(
  url: string,
  headers: HeadersInit,
  signal: AbortSignal,
  onRecord: (value: unknown) => void,
): Promise<void> {
  const res = await armsFetch(url, { headers, signal })
  if (!res.ok) {
    const t = await res.text().catch(() => '')
    throw new Error(t || String(res.status))
  }
  const body = res.body
  if (!body) throw new Error('No response body')

  const reader = body.getReader()
  const dec = new TextDecoder()
  let buf = ''

  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      const parts = buf.split('\n')
      buf = parts.pop() ?? ''
      for (const line of parts) {
        const s = line.trim()
        if (!s) continue
        try {
          onRecord(JSON.parse(s) as unknown)
        } catch {
          /* skip bad line */
        }
      }
    }
  } catch (e) {
    if (signal.aborted) return
    if (e instanceof Error && e.name === 'AbortError') return
    throw e
  }
}

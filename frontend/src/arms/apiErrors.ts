/**
 * Parse a positive integer resource id from user input.
 * `Number('') === 0` in JavaScript — never use bare `Number()` for optional ids.
 */
export function parsePositiveIntId(raw: string): number | null {
  const t = raw.trim()
  if (!t) return null
  const n = Number(t)
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) return null
  return n
}

function messageFromParsedBody(j: { message?: unknown; error?: unknown }): string {
  const { message, error } = j
  if (typeof message === 'string' && message.trim()) return message.trim()
  if (Array.isArray(message)) {
    const parts = message
      .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
      .map((m) => m.trim())
    if (parts.length) return parts.join('; ')
  }
  if (typeof error === 'string' && error.trim()) return error.trim()
  return ''
}

/** Prefer Nest-style `{ message }` (and similar) instead of raw JSON in UI messages. */
export function errorMessageFromApiResponseBody(text: string): string {
  const t = text.trim()
  if (!t) return ''
  try {
    const j = JSON.parse(t) as { message?: unknown; error?: unknown }
    const fromBody = messageFromParsedBody(j)
    if (fromBody) return fromBody
  } catch {
    /* plain text or HTML error body */
  }
  return t
}

const HTTP_STATUS_HINTS: Partial<Record<number, string>> = {
  400: 'The request could not be processed. Check your input and try again.',
  401: 'Sign-in was not successful. Check your login id and password.',
  403: 'You do not have permission for this action.',
  404: 'The requested resource was not found.',
  409: 'This action conflicts with the current data. Refresh the page and try again.',
  429: 'Too many attempts. Please wait a moment and try again.',
  500: 'The server reported an error. If this continues, contact support.',
  502: 'Could not reach the API (often the dev proxy). From the repo root run npm run dev, or set VITE_DEV_PROXY_TARGET to match backend PORT — see README "Run locally".',
  503: 'The service is temporarily unavailable. Try again in a few moments.',
  504: 'The server took too long to respond. Try again.',
}

function looksLikeHtmlSnippet(text: string): boolean {
  const s = text.slice(0, 80).trimStart().toLowerCase()
  return s.startsWith('<!') || s.startsWith('<html') || s.startsWith('<head')
}

/**
 * Combines parsed API JSON (or plain text) with sensible fallbacks when the body
 * is empty (common for dev-proxy failures) or an HTML error page.
 */
export function errorMessageFromHttpFailure(status: number, bodyText: string): string {
  const fromBody = errorMessageFromApiResponseBody(bodyText).trim()
  if (fromBody && !looksLikeHtmlSnippet(fromBody)) {
    return fromBody
  }
  return HTTP_STATUS_HINTS[status] ?? `Request failed (HTTP ${status}).`
}

const NETWORK_ERR_RE = /econnrefused|enotfound|etimedout|networkerror|failed to fetch|load failed|fetch failed/i

/** Shown on the login page when the health check fails (dev connectivity). */
export const LOGIN_API_UNREACHABLE_HINT =
  'The API is not reachable. From the repository root run `npm run dev` (starts the API on port 3000 and aligns the Vite proxy). ' +
  'If you run the SPA alone, start the backend first and set `VITE_DEV_PROXY_TARGET` in `frontend/.env` to match the port the API logs (for example http://127.0.0.1:3000).'

const CONNECT_HINT =
  'Could not connect to the API (connection refused or unreachable). ' +
  'From the repository root run `npm run dev` (recommended). ' +
  'Otherwise start the backend, confirm the listening port, and set `VITE_DEV_PROXY_TARGET` in `frontend/.env` to that URL (for example http://127.0.0.1:3000). ' +
  'Wrong login id or password returns a different message (invalid credentials), not this one.'

function flattenedErrorText(err: Error): string {
  if (err.name === 'AggregateError' && 'errors' in err) {
    const agg = err as AggregateError & { errors?: unknown[] }
    if (Array.isArray(agg.errors) && agg.errors.length) {
      return [err.message, ...agg.errors.map((e) => String(e))].join(' ')
    }
  }
  return err.message || ''
}

/**
 * Maps low-level fetch/proxy failures to a single user-facing explanation.
 * Returns null when the error should be rethrown unchanged.
 */
export function describeNetworkOrProxyFailure(err: unknown): string | null {
  if (!(err instanceof Error)) return null
  const flat = flattenedErrorText(err)
  if (NETWORK_ERR_RE.test(flat)) {
    return CONNECT_HINT
  }
  if (err instanceof TypeError && /fetch|network|load/i.test(err.message)) {
    return CONNECT_HINT
  }
  return null
}

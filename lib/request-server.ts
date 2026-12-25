import 'server-only'

/* Helpers shared by the public POST routes: /api/quote and /api/visit. */

/** One line of text: control characters and runs of whitespace become a single space. */
export function line(value: unknown, max = Infinity): string {
  if (typeof value !== 'string') return ''
  const flat = value.replace(/[\p{Cc}\s]+/gu, ' ').trim()
  // toWellFormed: a cap can cut an emoji in half, and Postgres rejects the leftover half.
  return flat.slice(0, max).toWellFormed().trim()
}

/** The first x-forwarded-for address, as sent. Not checked: use visitorIp for a valid address. */
export const forwardedFor = (headers: Headers): string | null => headers.get('x-forwarded-for')?.split(',')[0].trim() || null

export const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** Error codes only. Database messages can quote the row, which holds personal data. */
export function logFailureAs(scope: string, step: string, error: unknown) {
  const { code, name } = (error ?? {}) as { code?: unknown; name?: unknown }
  console.error(`[${scope}] ${step} failed`, { code: String(code || name || 'unknown') })
}

export const contentType = (request: Request) => request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()

/** The body as text, or null once it passes the limit (the header can be missing or wrong). */
export async function readBody(request: Request, maxBytes: number): Promise<string | null> {
  if (Number(request.headers.get('content-length')) > maxBytes) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export function parseObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text)
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

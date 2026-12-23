import 'server-only'
import { createHash } from 'node:crypto'
import type { EmailMessage, SendResult } from '@/lib/email/brevo'
import { adminNotification, clientConfirmation, type EmailBrief } from '@/lib/email/templates'
import {
  FEATURES,
  REPLY_BY,
  SERVICES,
  TIMELINES,
  normaliseGhanaMobile,
  validateBrief,
  type BriefErrors,
  type QuoteBrief,
} from '@/lib/quote'

export const MAX_BODY_BYTES = 16 * 1024
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const MIN_FILL_MS = 3000
const MAX_FILL_MS = 6 * 60 * MINUTE
const EMAIL_MAX = 254

export type NewQuoteRow = {
  services: string[]
  features: string[]
  budget: string
  timeline: string
  about: string
  reference_links: string
  name: string
  business: string
  whatsapp: string
  email: string
  reply_by: string
  ip_hash: string | null
  user_agent: string | null
  spam_signals: string[]
}

export type EmailStatus = { notified_at: string | null; confirmation_sent_at: string | null; email_error: string | null }

export type QuoteDb = {
  /** Briefs saved from this address since the given time. */
  countSince(ipHash: string, since: Date): Promise<number>
  insert(row: NewQuoteRow): Promise<{ id: string; reference: string }>
  recordEmail(id: string, status: EmailStatus): Promise<void>
}

export type QuoteHandlerDeps = {
  db: QuoteDb
  mailer: (message: EmailMessage) => Promise<SendResult>
  now: () => number
  salt: string
  /** Exact origins, compared as whole strings. */
  allowedOrigins: string[]
  siteUrl: string
  /** Read when the email is sent, so a missing setting cannot fail the request. */
  notifyTo: () => string
  /** Runs work after the response is sent: `after` from next/server. */
  defer: (task: () => Promise<void>) => void
}

/* ---------- Pure rules ---------- */

/** One line of text: control characters and runs of whitespace become a single space. */
function line(value: unknown, max = Infinity): string {
  if (typeof value !== 'string') return ''
  const flat = value.replace(/[\p{Cc}\s]+/gu, ' ').trim()
  // toWellFormed: a cap can cut an emoji in half, and Postgres rejects the leftover half.
  return flat.slice(0, max).toWellFormed().trim()
}

/** Text that keeps its line breaks. Not cut to length: validateBrief reports text that is too long. */
function paragraphs(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[^\P{Cc}\n]+/gu, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .toWellFormed()
    .trim()
}

const pick = (value: unknown, allowed: readonly string[]) =>
  Array.isArray(value) ? allowed.filter((option) => value.includes(option)) : []

/** A brief built only from known fields, with known options and safe text. */
export function sanitiseBrief(input: Record<string, unknown>): QuoteBrief {
  return {
    services: pick(input.services, SERVICES),
    features: pick(input.features, FEATURES),
    budget: line(input.budget, 120),
    timeline: TIMELINES.find((option) => option === input.timeline) ?? '',
    about: paragraphs(input.about),
    references: line(input.references),
    name: line(input.name, 120),
    business: line(input.business, 160),
    whatsapp: line(input.whatsapp),
    email: line(input.email),
    replyBy: REPLY_BY.find((option) => option === input.replyBy) ?? 'WhatsApp',
  }
}

function serverErrors(brief: QuoteBrief): BriefErrors {
  const errors = validateBrief(brief)
  if (brief.email.length > EMAIL_MAX) errors.email = 'Enter a valid email address, or leave it blank.'
  return errors
}

/**
 * `drop` names a sure sign of a bot: the brief is not saved. `signals` are only suspicious: the brief is saved
 * and flagged, so an odd timer never costs a real lead.
 */
export function checkSpam(input: Record<string, unknown>): { drop: 'honeypot' | 'too_fast' | null; signals: string[] } {
  const { company_site: honeypot, elapsedMs } = input
  if (honeypot) return { drop: 'honeypot', signals: [] }
  if (typeof elapsedMs === 'number' && elapsedMs < MIN_FILL_MS) return { drop: 'too_fast', signals: [] }
  const plausible = Number.isInteger(elapsedMs) && (elapsedMs as number) <= MAX_FILL_MS
  return { drop: null, signals: plausible ? [] : ['slow_or_missing_timer'] }
}

/** `counts` are the briefs already saved from one address. */
export function rateLimitDecision(counts: { tenMinutes: number; day: number }): 'allow' | 'limit' {
  return counts.tenMinutes > 3 || counts.day > 10 ? 'limit' : 'allow'
}

export const hashIp = (ip: string, salt: string) => createHash('sha256').update(ip + salt).digest('hex')

function clientIp(headers: Headers): string | null {
  return headers.get('x-forwarded-for')?.split(',')[0].trim() || headers.get('x-real-ip')?.trim() || null
}

/* ---------- Request handling ---------- */

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** Error codes only. Database messages can quote the row, which holds personal data. */
export function logFailure(step: string, error: unknown) {
  const { code, name } = (error ?? {}) as { code?: unknown; name?: unknown }
  console.error(`[quote] ${step} failed`, { code: String(code || name || 'unknown') })
}

/** The body as text, or null once it passes the limit (the header can be missing or wrong). */
async function readBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BODY_BYTES) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function parseObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text)
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export function createQuoteHandler(deps: QuoteHandlerDeps) {
  const { db, now, salt } = deps

  /** The mailer's result, even if building or sending the message throws. */
  async function send(build: () => EmailMessage): Promise<SendResult> {
    try {
      return await deps.mailer(build())
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  async function sendEmails(brief: EmailBrief) {
    const [notification, confirmation] = await Promise.all([
      send(() => ({ ...adminNotification(brief, deps.siteUrl), to: deps.notifyTo(), replyTo: brief.email || undefined })),
      brief.email ? send(() => ({ ...clientConfirmation(brief), to: brief.email })) : null,
    ])
    const at = new Date(now()).toISOString()
    const problems = [
      notification.ok ? null : `Notification: ${notification.error}`,
      !confirmation || confirmation.ok ? null : `Confirmation: ${confirmation.error}`,
    ].filter(Boolean)
    try {
      await db.recordEmail(brief.id, {
        notified_at: notification.ok ? at : null,
        confirmation_sent_at: confirmation?.ok ? at : null,
        email_error: problems.length ? problems.join(' | ').slice(0, 500) : null,
      })
    } catch (error) {
      logFailure('email status update', error)
    }
  }

  async function isRateLimited(ipHash: string) {
    const [tenMinutes, day] = await Promise.all([
      db.countSince(ipHash, new Date(now() - 10 * MINUTE)),
      db.countSince(ipHash, new Date(now() - DAY)),
    ])
    return rateLimitDecision({ tenMinutes, day }) === 'limit'
  }

  return async function handleQuote(request: Request): Promise<Response> {
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' })
    const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
    if (type !== 'application/json') return json(415, { error: 'unsupported_media_type' })

    const text = await readBody(request)
    if (text === null) return json(413, { error: 'too_large' })

    const origin = request.headers.get('origin')
    if (!origin || !deps.allowedOrigins.includes(origin)) return json(403, { error: 'forbidden' })

    const input = parseObject(text)
    if (!input) return json(400, { error: 'bad_request' })

    const spam = checkSpam(input)
    if (spam.drop) {
      // Looks like success, but with no reference: none was issued. The reason is logged to spot false positives.
      console.warn('[quote] dropped as spam', { reason: spam.drop })
      return json(201, { reference: null })
    }

    try {
      const ip = clientIp(request.headers)
      const ipHash = ip ? hashIp(ip, salt) : null
      if (ipHash && (await isRateLimited(ipHash))) return json(429, { error: 'rate_limited' })

      const brief = sanitiseBrief(input)
      const errors = serverErrors(brief)
      const whatsapp = normaliseGhanaMobile(brief.whatsapp)
      if (Object.keys(errors).length || !whatsapp) return json(422, { error: 'invalid', errors })

      const { id, reference } = await db.insert({
        services: brief.services,
        features: brief.features,
        budget: brief.budget,
        timeline: brief.timeline,
        about: brief.about,
        reference_links: brief.references,
        name: brief.name,
        business: brief.business,
        whatsapp,
        email: brief.email,
        reply_by: brief.replyBy,
        ip_hash: ipHash,
        user_agent: line(request.headers.get('user-agent'), 300) || null,
        spam_signals: spam.signals,
      })
      deps.defer(() => sendEmails({ ...brief, whatsapp, id, reference }))
      return json(201, { reference })
    } catch (error) {
      logFailure('save', error)
      return json(500, { error: 'server' })
    }
  }
}

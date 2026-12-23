/* Quote brief: types, options, validation and formatting. Pure: no React, no network. */

export type ReplyBy = 'WhatsApp' | 'Email' | 'Phone call'

export type QuoteBrief = {
  services: string[]
  features: string[]
  budget: string
  timeline: string
  about: string
  references: string
  name: string
  business: string
  whatsapp: string
  email: string
  replyBy: ReplyBy
}

export type BriefErrors = Partial<Record<keyof QuoteBrief, string>>

export const SERVICES = [
  'Website',
  'Web app / platform',
  'Online store',
  'Booking system',
  'Admin / CMS',
  'Redesign / fix',
  'Landing page',
  'Maintenance',
] as const

export const FEATURES = [
  'Payments (Paystack / MoMo)',
  'Accounts & login',
  'Bookings',
  'Admin dashboard',
  'Email notifications',
  'WhatsApp ordering',
  'Blog / news',
  'Not sure yet',
] as const

export const TIMELINES = ['ASAP', '1 month', '1–3 months', 'Flexible'] as const

export const REPLY_BY: readonly ReplyBy[] = ['WhatsApp', 'Email', 'Phone call']

export const ABOUT_MAX = 1500
export const REFERENCES_MAX = 500

export const emptyBrief: QuoteBrief = {
  services: ['Website'],
  features: [],
  budget: '',
  timeline: '',
  about: '',
  references: '',
  name: '',
  business: '',
  whatsapp: '',
  email: '',
  replyBy: 'WhatsApp',
}

/** A Ghana mobile number as "+233XXXXXXXXX", from "0XXXXXXXXX" or "+233XXXXXXXXX" (spaces, dashes, brackets allowed). */
export function normaliseGhanaMobile(input: string): string | null {
  const compact = input.trim().replace(/[\s\-().]/g, '')
  const local = /^0(\d{9})$/.exec(compact)
  if (local) return `+233${local[1]}`
  const intl = /^\+?233(\d{9})$/.exec(compact)
  if (intl) return `+233${intl[1]}`
  return null
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Every value trimmed, lists de-duplicated. */
export function cleanBrief(b: QuoteBrief): QuoteBrief {
  const list = (items: string[]) => [...new Set(items.map((item) => item.trim()).filter(Boolean))]
  return {
    ...b,
    services: list(b.services),
    features: list(b.features),
    budget: b.budget.trim(),
    timeline: b.timeline.trim(),
    about: b.about.trim(),
    references: b.references.trim(),
    name: b.name.trim(),
    business: b.business.trim(),
    whatsapp: b.whatsapp.trim(),
    email: b.email.trim(),
  }
}

/** Field → message for each problem. An empty object means the brief can be sent. */
export function validateBrief(brief: QuoteBrief): BriefErrors {
  const b = cleanBrief(brief)
  const errors: BriefErrors = {}
  if (b.services.length === 0) errors.services = 'Pick at least one thing you need.'
  if (b.about.length > ABOUT_MAX) errors.about = `Keep this under ${ABOUT_MAX} characters (now ${b.about.length}).`
  if (b.references.length > REFERENCES_MAX) errors.references = `Keep links under ${REFERENCES_MAX} characters (now ${b.references.length}).`
  if (!b.name) errors.name = 'Enter your name.'
  if (!b.whatsapp) errors.whatsapp = 'Enter your WhatsApp number.'
  else if (!normaliseGhanaMobile(b.whatsapp)) errors.whatsapp = 'Enter a Ghana mobile number, e.g. 024 123 4567 or +233 24 123 4567.'
  if (b.email && !EMAIL.test(b.email)) errors.email = 'Enter a valid email address, or leave it blank.'
  return errors
}

/** The brief as a plain-text message. Empty fields are left out. */
export function formatBrief(brief: QuoteBrief, reference = ''): string {
  const b = cleanBrief(brief)
  const lines: Array<[string, string]> = [
    ['Reference', reference],
    ['Services', b.services.join(', ')],
    ['Features', b.features.join(', ')],
    ['Budget', b.budget],
    ['Timeline', b.timeline],
    ['About the project', b.about],
    ['References', b.references],
    ['Name', b.name],
    ['Business', b.business],
    ['WhatsApp', normaliseGhanaMobile(b.whatsapp) ?? b.whatsapp],
    ['Email', b.email],
    ['Best way to reach me', b.replyBy],
  ]
  return ["Hi NorthStack, I'd like a quote.", '', ...lines.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`)].join('\n')
}

/** The brief plus the spam checks the server reads. */
export type QuoteSubmission = QuoteBrief & {
  /** Honeypot: people never see this field, so it must stay empty. */
  company_site: string
  /** How long the form was open (ms), measured in the browser without using its clock. */
  elapsedMs: number
}

export type SubmitResult =
  /** `reference` is null when the server accepted the brief without issuing one. */
  | { ok: true; channel: 'saved'; reference: string | null }
  | { ok: false; reason: 'rate_limited' | 'invalid' | 'network' | 'server'; errors?: BriefErrors }

const SUBMIT_TIMEOUT_MS = 15_000

/** The messages for fields we know, or null when there are none to show. */
function readErrors(value: unknown): BriefErrors | null {
  if (!value || typeof value !== 'object') return null
  const known = Object.entries(value).filter(([field, message]) => field in emptyBrief && typeof message === 'string')
  return known.length ? (Object.fromEntries(known) as BriefErrors) : null
}

/** Sends the brief to the server. Never throws. */
export async function submitBrief(submission: QuoteSubmission): Promise<SubmitResult> {
  let response: Response
  try {
    response = await fetch('/api/quote', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(submission),
      signal: AbortSignal.timeout(SUBMIT_TIMEOUT_MS),
    })
  } catch {
    return { ok: false, reason: 'network' }
  }
  if (response.status === 429) return { ok: false, reason: 'rate_limited' }

  const body: { reference?: unknown; errors?: unknown } | null = await response.json().catch(() => null)
  const reference = body?.reference
  if (response.status === 201 && (typeof reference === 'string' || reference === null)) {
    return { ok: true, channel: 'saved', reference }
  }
  const errors = response.status === 422 ? readErrors(body?.errors) : null
  return errors ? { ok: false, reason: 'invalid', errors } : { ok: false, reason: 'server' }
}

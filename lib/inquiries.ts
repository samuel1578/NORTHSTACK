/* Inquiries inbox: types, filters and formatting. Pure: no React, no database. */

import { site } from '@/lib/site'

export const STATUSES = ['new', 'in_review', 'quoted', 'won', 'lost', 'spam', 'archived'] as const
export type QuoteStatus = (typeof STATUSES)[number]

export const STATUS_LABELS: Record<QuoteStatus, string> = {
  new: 'New',
  in_review: 'In review',
  quoted: 'Quoted',
  won: 'Won',
  lost: 'Lost',
  spam: 'Spam',
  archived: 'Archived',
}

export const isStatus = (value: unknown): value is QuoteStatus => STATUSES.includes(value as QuoteStatus)

export const NOTES_MAX = 5000
export const PAGE_SIZE = 25

/** A `quote_requests` row, without the columns the inbox never shows (ip_hash, user_agent). */
export type Inquiry = {
  id: string
  reference: string
  created_at: string
  updated_at: string
  status: QuoteStatus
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
  source_path: string
  admin_notes: string
  seen_at: string | null
  notified_at: string | null
  confirmation_sent_at: string | null
  email_error: string | null
  spam_signals: string[]
}

export const INQUIRY_COLUMNS =
  'id, reference, created_at, updated_at, status, services, features, budget, timeline, about, reference_links, name, business, whatsapp, email, reply_by, source_path, admin_notes, seen_at, notified_at, confirmation_sent_at, email_error, spam_signals'

export type InquiryListItem = Pick<
  Inquiry,
  'id' | 'reference' | 'created_at' | 'status' | 'services' | 'name' | 'business' | 'reply_by' | 'seen_at'
>
export const LIST_COLUMNS = 'id, reference, created_at, status, services, name, business, reply_by, seen_at'

/* ---------- List filters ---------- */

/** "active" is everything except spam and archived. */
export type InquiryFilter = 'active' | QuoteStatus
export type ListParams = { filter: InquiryFilter; q: string; page: number }

export const FILTERS: ReadonlyArray<{ value: InquiryFilter; label: string }> = [
  { value: 'active', label: 'All active' },
  ...STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] })),
]

type SearchParam = string | string[] | undefined

export function parseListParams(params: Record<string, SearchParam>): ListParams {
  const first = (key: string) => {
    const value = params[key]
    return (Array.isArray(value) ? value[0] : value) ?? ''
  }
  const status = first('status')
  const page = /^[1-9]\d{0,5}$/.test(first('page')) ? Number(first('page')) : 1
  return { filter: isStatus(status) ? status : 'active', q: first('q').trim().slice(0, 80), page }
}

export function listUrl({ filter, q, page }: ListParams): string {
  const params = new URLSearchParams()
  if (filter !== 'active') params.set('status', filter)
  if (q) params.set('q', q)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return `/admin/inquiries${query ? `?${query}` : ''}`
}

/** A PostgREST `or` filter. The term is escaped for LIKE, then quoted so commas and brackets stay part of it. */
export function searchFilter(term: string): string {
  const like = term.replace(/[\\%_]/g, '\\$&')
  const quoted = `"%${like.replace(/[\\"]/g, '\\$&')}%"`
  return ['name', 'business', 'reference', 'email'].map((column) => `${column}.ilike.${quoted}`).join(',')
}

export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

/* ---------- Display ---------- */

const dateTime = new Intl.DateTimeFormat('en-GB', { timeZone: site.timeZone, dateStyle: 'medium', timeStyle: 'short' })
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

const relative = new Intl.RelativeTimeFormat('en-GB')
const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
]

/** "5 minutes ago". */
export function relativeTime(iso: string, now: number): string {
  const seconds = Math.max(0, (now - Date.parse(iso)) / 1000)
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit)
  }
  return 'just now'
}

/** Splits free text into parts, with an href for the ones that are web addresses. */
export function parseLinks(text: string): Array<{ text: string; href: string | null }> {
  return text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((part) => {
      const candidate = /^https?:\/\//i.test(part) ? part : /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(part) ? `https://${part}` : null
      return { text: part, href: candidate && URL.canParse(candidate) ? new URL(candidate).href : null }
    })
}

/** wa.me link that opens a chat with the client, with a greeting that names their brief. */
export function contactClientUrl({ whatsapp, name, reference }: { whatsapp: string; name: string; reference: string }): string {
  const greeting = `Hi ${name}, this is Samuel from ${site.shortName} about your brief ${reference}.`
  return `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(greeting)}`
}

/* Visits: page-load rule, cleaning, and the /admin/visitors filters. Pure: no React, no database. */

/** Column limits in supabase/migrations/20261225150000_visit_events.sql. */
export const LIMITS = {
  country: 2,
  region: 3,
  city: 120,
  timezone: 64,
  path: 512,
  referrerHost: 255,
  utm: 100,
  userAgent: 512,
  browser: 64,
  os: 64,
  deviceType: 32,
  language: 64,
  pixels: 20_000,
  durationMs: 86_400_000,
} as const

export type VisitEnvironment = 'production' | 'preview'

/** Where visits are logged, or null for "do not log" (local development, or an unknown value). */
export function visitEnvironment(vercelEnv = process.env.VERCEL_ENV): VisitEnvironment | null {
  return vercelEnv === 'production' || vercelEnv === 'preview' ? vercelEnv : null
}

/* ---------- Beacon payloads (browser → /api/visit) ---------- */

export type PageviewPayload = {
  type: 'pageview'
  sessionId?: string
  path: string
  referrer?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  screenW?: number
  screenH?: number
  viewportW?: number
  viewportH?: number
}
export type PageLeavePayload = { type: 'event'; name: 'page_leave'; sessionId?: string; path: string; durationMs: number; scrollPct: number }
export type ContactClickPayload = { type: 'event'; name: 'contact_click'; sessionId?: string; path: string }
export type VisitPayload = PageviewPayload | PageLeavePayload | ContactClickPayload

/* ---------- Page-load rule ---------- */

/**
 * True for a person or bot opening a page, false for prefetches and in-app data requests. Next.js hides its own
 * `rsc` and `next-router-prefetch` headers from the proxy, so those are filtered by the matcher in proxy.ts instead.
 */
export function isPageLoad(method: string, headers: Headers): boolean {
  if (method !== 'GET') return false
  if (['purpose', 'sec-purpose'].some((name) => headers.get(name)?.toLowerCase().includes('prefetch'))) return false
  const destination = headers.get('sec-fetch-dest')
  if (destination !== null) return destination === 'document'
  // Older browsers and most bots do not send sec-fetch-dest.
  return headers.get('accept')?.toLowerCase().includes('text/html') ?? false
}

/* ---------- Cleaning ---------- */

/** decodeURIComponent, or the text as given when it is not valid encoding. */
export function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** The path without its query string or fragment, cut to the column limit. Null when it is not a path. */
export function cleanPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/')) return null
  return value.split(/[?#]/)[0].replace(/\p{Cc}/gu, '').slice(0, LIMITS.path).toWellFormed()
}

/** The referring site's host, or null when it is missing, invalid or one of our own. */
export function externalHost(referrer: unknown, ownHosts: readonly string[]): string | null {
  if (typeof referrer !== 'string' || !URL.canParse(referrer)) return null
  const { protocol, hostname } = new URL(referrer)
  if (protocol !== 'https:' && protocol !== 'http:') return null
  return ownHosts.includes(hostname) ? null : hostname.slice(0, LIMITS.referrerHost)
}

/* ---------- /admin/visitors filters ---------- */

const HOUR = 3_600_000
export const PERIODS = [
  { value: '24h', label: '24 hours', ms: 24 * HOUR },
  { value: '7d', label: '7 days', ms: 7 * 24 * HOUR },
  { value: '30d', label: '30 days', ms: 30 * 24 * HOUR },
] as const
export const ENVIRONMENTS: ReadonlyArray<{ value: VisitEnvironment; label: string }> = [
  { value: 'production', label: 'Production' },
  { value: 'preview', label: 'Preview' },
]
export const VISITS_PAGE_SIZE = 25

export type VisitPeriod = (typeof PERIODS)[number]['value']
export type VisitParams = {
  period: VisitPeriod
  environment: VisitEnvironment
  hideBots: boolean
  /** Page of the recent activity table. */
  page: number
  /** Page of the IP summary table. */
  ipPage: number
}

export function parseVisitParams(params: Record<string, string | string[] | undefined>): VisitParams {
  const first = (key: string) => {
    const value = params[key]
    return (Array.isArray(value) ? value[0] : value) ?? ''
  }
  const pageNumber = (key: string) => (/^[1-9]\d{0,5}$/.test(first(key)) ? Number(first(key)) : 1)
  return {
    period: PERIODS.find(({ value }) => value === first('period'))?.value ?? '7d',
    environment: ENVIRONMENTS.find(({ value }) => value === first('env'))?.value ?? 'production',
    hideBots: first('bots') !== 'show',
    page: pageNumber('page'),
    ipPage: pageNumber('ips'),
  }
}

export function visitorsUrl({ period, environment, hideBots, page, ipPage }: VisitParams): string {
  const params = new URLSearchParams()
  if (period !== '7d') params.set('period', period)
  if (environment !== 'production') params.set('env', environment)
  if (!hideBots) params.set('bots', 'show')
  if (page > 1) params.set('page', String(page))
  if (ipPage > 1) params.set('ips', String(ipPage))
  const query = params.toString()
  return `/admin/visitors${query ? `?${query}` : ''}`
}

export const periodStart = (period: VisitPeriod, now: number) =>
  new Date(now - PERIODS.find(({ value }) => value === period)!.ms).toISOString()

/** How often each value appears, most frequent first. */
export function countValues(values: ReadonlyArray<string | null>, top = 10): Array<{ value: string | null; count: number }> {
  const counts = new Map<string | null, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count).slice(0, top)
}

const countryNames = new Intl.DisplayNames('en-GB', { type: 'region' })
export function countryName(code: string | null): string {
  if (!code) return 'Unknown'
  return /^[A-Z]{2}$/.test(code) ? (countryNames.of(code) ?? code) : code
}

/** "45s", "3m 05s", "1h 02m". */
export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${pad(seconds % 60)}s`
  return `${Math.floor(seconds / 3600)}h ${pad(Math.floor((seconds % 3600) / 60))}m`
}

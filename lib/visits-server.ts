import 'server-only'
import { isIP } from 'node:net'
import { userAgent } from 'next/server'
import { isUuid } from '@/lib/inquiries'
import { contentType, forwardedFor, json, line, logFailureAs, parseObject, readBody } from '@/lib/request-server'
import { LIMITS, cleanPath, externalHost, isPageLoad, safeDecode, type VisitEnvironment } from '@/lib/visits'

export const MAX_VISIT_BYTES = 4 * 1024

/** What the server works out for itself. Nothing here is taken from the beacon's body. */
type VisitContext = {
  environment: VisitEnvironment
  ip: string | null
  country: string | null
  region: string | null
  city: string | null
  timezone: string | null
  user_agent: string | null
  browser: string | null
  os: string | null
  device_type: string | null
  is_bot: boolean
  language: string | null
}

type VisitDetails = {
  source: 'request' | 'pageview' | 'event'
  event_name: 'page_leave' | 'contact_click' | null
  session_id: string | null
  path: string
  referrer_host: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  screen_w: number | null
  screen_h: number | null
  viewport_w: number | null
  viewport_h: number | null
  duration_ms: number | null
  scroll_pct: number | null
}

/** A `visit_events` row, without the columns the database fills in. */
export type VisitRow = VisitContext & VisitDetails

type InsertVisit = (row: VisitRow) => Promise<void>

/* ---------- Reading the request ---------- */

/** The visitor's address, or null when it is missing or not an address. */
export function visitorIp(headers: Headers): string | null {
  const ip = forwardedFor(headers)?.replace(/^::ffff:(?=\d+\.)/i, '')
  // Postgres has no zone suffix ("fe80::1%eth0"), but isIP accepts one.
  return ip && isIP(ip) && !ip.includes('%') ? ip : null
}

const text = (value: unknown, max: number) => line(value, max) || null

export function visitContext(headers: Headers, environment: VisitEnvironment): VisitContext {
  const { browser, os, device, isBot } = userAgent({ headers })
  return {
    environment,
    ip: visitorIp(headers),
    country: text(headers.get('x-vercel-ip-country'), LIMITS.country),
    region: text(headers.get('x-vercel-ip-country-region'), LIMITS.region),
    // Vercel percent-encodes city names.
    city: text(safeDecode(headers.get('x-vercel-ip-city') ?? ''), LIMITS.city),
    timezone: text(headers.get('x-vercel-ip-timezone'), LIMITS.timezone),
    user_agent: text(headers.get('user-agent'), LIMITS.userAgent),
    browser: text(browser.name, LIMITS.browser),
    os: text(os.name, LIMITS.os),
    // The parser names every type except desktop.
    device_type: text(device.type ?? (os.name ? 'desktop' : null), LIMITS.deviceType),
    is_bot: isBot,
    language: text(headers.get('accept-language')?.split(/[,;]/)[0], LIMITS.language),
  }
}

const NO_DETAILS = {
  event_name: null,
  session_id: null,
  referrer_host: null,
  utm_source: null,
  utm_medium: null,
  utm_campaign: null,
  screen_w: null,
  screen_h: null,
  viewport_w: null,
  viewport_h: null,
  duration_ms: null,
  scroll_pct: null,
} as const

const hostsOf = (origins: string[]) => origins.map((origin) => new URL(origin).hostname)

/* ---------- Page requests, from proxy.ts ---------- */

type PageRequest = { method: string; headers: Headers; nextUrl: URL }

export type RequestLoggerDeps = {
  environment: () => VisitEnvironment | null
  insert: InsertVisit
  allowedOrigins: () => string[]
}

/** Logs a page load in the background. Never throws and never waits, so it cannot break or delay the page. */
export function createRequestLogger({ environment, insert, allowedOrigins }: RequestLoggerDeps) {
  return function logPageRequest(request: PageRequest, waitUntil: (task: Promise<unknown>) => void): void {
    try {
      const env = environment()
      if (!env || !isPageLoad(request.method, request.headers)) return
      const { pathname, searchParams, hostname } = request.nextUrl
      const path = cleanPath(pathname)
      if (!path) return
      const row: VisitRow = {
        ...visitContext(request.headers, env),
        ...NO_DETAILS,
        source: 'request',
        path,
        referrer_host: externalHost(request.headers.get('referer'), [hostname, ...hostsOf(allowedOrigins())]),
        utm_source: text(searchParams.get('utm_source'), LIMITS.utm),
        utm_medium: text(searchParams.get('utm_medium'), LIMITS.utm),
        utm_campaign: text(searchParams.get('utm_campaign'), LIMITS.utm),
      }
      waitUntil(insert(row).catch((error) => logFailureAs('visits', 'request insert', error)))
    } catch (error) {
      logFailureAs('visits', 'request', error)
    }
  }
}

/* ---------- Browser events, from /api/visit ---------- */

/** Every key each kind of event may send. Anything else is refused. */
const KEYS = {
  pageview: ['type', 'sessionId', 'path', 'referrer', 'utmSource', 'utmMedium', 'utmCampaign', 'screenW', 'screenH', 'viewportW', 'viewportH'],
  page_leave: ['type', 'name', 'sessionId', 'path', 'durationMs', 'scrollPct'],
  contact_click: ['type', 'name', 'sessionId', 'path'],
} as const

const isOptionalText = (value: unknown) => value === undefined || typeof value === 'string'
const isWhole = (value: unknown, max: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max

/** The row's details, or null when anything is unknown, missing, mistyped or out of range. Long text is cut, not refused. */
export function parseVisit(input: Record<string, unknown>, ownHosts: readonly string[]): VisitDetails | null {
  const { type, name, sessionId } = input
  const kind = type === 'pageview' ? 'pageview' : type === 'event' && (name === 'page_leave' || name === 'contact_click') ? name : null
  if (!kind || Object.keys(input).some((key) => !(KEYS[kind] as readonly string[]).includes(key))) return null

  const path = cleanPath(input.path)
  if (!path) return null
  // Absent on pages without a secure context, where browsers offer no randomUUID.
  if (sessionId !== undefined && (typeof sessionId !== 'string' || !isUuid(sessionId))) return null
  const base = { ...NO_DETAILS, session_id: sessionId ?? null, path }

  if (kind === 'contact_click') return { ...base, source: 'event', event_name: kind }
  if (kind === 'page_leave') {
    const { durationMs, scrollPct } = input
    if (!isWhole(durationMs, LIMITS.durationMs) || !isWhole(scrollPct, 100)) return null
    return { ...base, source: 'event', event_name: kind, duration_ms: durationMs, scroll_pct: scrollPct }
  }

  const { referrer, utmSource, utmMedium, utmCampaign, screenW, screenH, viewportW, viewportH } = input
  if (![referrer, utmSource, utmMedium, utmCampaign].every(isOptionalText)) return null
  const sizes = [screenW, screenH, viewportW, viewportH].map((size) => size ?? null)
  if (!sizes.every((size) => size === null || isWhole(size, LIMITS.pixels))) return null
  const [screen_w, screen_h, viewport_w, viewport_h] = sizes as Array<number | null>
  return {
    ...base,
    source: 'pageview',
    referrer_host: externalHost(referrer, ownHosts),
    utm_source: text(utmSource, LIMITS.utm),
    utm_medium: text(utmMedium, LIMITS.utm),
    utm_campaign: text(utmCampaign, LIMITS.utm),
    screen_w,
    screen_h,
    viewport_w,
    viewport_h,
  }
}

export type VisitHandlerDeps = {
  environment: VisitEnvironment | null
  insert: InsertVisit
  /** Exact origins, compared as whole strings. */
  allowedOrigins: string[]
  /** Runs work after the response is sent: `after` from next/server. */
  defer: (task: () => Promise<void>) => void
}

export function createVisitHandler({ environment, insert, allowedOrigins, defer }: VisitHandlerDeps) {
  return async function handleVisit(request: Request): Promise<Response> {
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' })
    if (contentType(request) !== 'application/json') return json(415, { error: 'unsupported_media_type' })

    const body = await readBody(request, MAX_VISIT_BYTES)
    if (body === null) return json(413, { error: 'too_large' })

    const origin = request.headers.get('origin')
    if (!origin || !allowedOrigins.includes(origin)) return json(403, { error: 'forbidden' })

    const input = parseObject(body)
    const details = input && parseVisit(input, hostsOf(allowedOrigins))
    if (!details) return json(400, { error: 'bad_request' })

    if (environment) {
      const row: VisitRow = { ...visitContext(request.headers, environment), ...details }
      defer(async () => {
        try {
          await insert(row)
        } catch (error) {
          logFailureAs('visits', 'event insert', error)
        }
      })
    }
    return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
  }
}

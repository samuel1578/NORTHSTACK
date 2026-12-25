import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VisitEnvironment } from '@/lib/visits'
import { MAX_VISIT_BYTES, createRequestLogger, createVisitHandler, parseVisit, visitContext, visitorIp, type VisitRow } from '@/lib/visits-server'

const ORIGIN = 'https://www.northstackgh.tech'
const SESSION = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const IP = '41.1.2.3'
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'

const pageview = (over: Record<string, unknown> = {}) => ({ type: 'pageview', sessionId: SESSION, path: '/work', screenW: 1920, screenH: 1080, viewportW: 1200, viewportH: 800, ...over })
const pageLeave = (over: Record<string, unknown> = {}) => ({ type: 'event', name: 'page_leave', sessionId: SESSION, path: '/work', durationMs: 5000, scrollPct: 80, ...over })

let log: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  log = vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('visitorIp', () => {
  it.each([
    ['41.1.2.3, 10.0.0.1', '41.1.2.3'],
    ['2001:db8::1', '2001:db8::1'],
    ['::ffff:41.1.2.3', '41.1.2.3'],
    ['fe80::1%eth0', null],
    ['999.1.1.1', null],
    ["1.1.1.1'; drop table x", null],
    ['unknown', null],
    ['', null],
  ])('%j → %j', (value, expected) => expect(visitorIp(new Headers({ 'x-forwarded-for': value }))).toBe(expected))
  it('is null without the header', () => expect(visitorIp(new Headers({ 'x-real-ip': IP }))).toBeNull())
})

describe('visitContext', () => {
  it('reads location, device and language from the headers', () => {
    const headers = new Headers({
      'x-forwarded-for': IP,
      'x-vercel-ip-country': 'BR',
      'x-vercel-ip-country-region': 'SP',
      'x-vercel-ip-city': 'S%C3%A3o%20Paulo',
      'x-vercel-ip-timezone': 'America/Sao_Paulo',
      'user-agent': CHROME,
      'accept-language': 'pt-BR,pt;q=0.9',
    })
    expect(visitContext(headers, 'production')).toEqual({
      environment: 'production', ip: IP, country: 'BR', region: 'SP', city: 'São Paulo', timezone: 'America/Sao_Paulo',
      user_agent: CHROME, browser: 'Chrome', os: 'Windows', device_type: 'desktop', is_bot: false, language: 'pt-BR',
    })
  })
  it('flags bots, cuts long text and leaves missing values null', () => {
    const context = visitContext(new Headers({ 'user-agent': `Googlebot/2.1 ${'x'.repeat(900)}` }), 'preview')
    expect(context).toMatchObject({ environment: 'preview', is_bot: true, ip: null, city: null, language: null, device_type: null })
    expect(context.user_agent).toHaveLength(512)
  })
})

describe('parseVisit', () => {
  const parse = (input: Record<string, unknown>) => parseVisit(input, ['www.northstackgh.tech'])
  it('cleans a pageview', () => {
    expect(parse(pageview({ path: '/work?x=1', referrer: 'https://t.co/abc', utmSource: ` ${'n'.repeat(300)}` }))).toMatchObject({
      source: 'pageview', event_name: null, session_id: SESSION, path: '/work', referrer_host: 't.co', utm_source: 'n'.repeat(100), screen_w: 1920, viewport_h: 800, duration_ms: null,
    })
  })
  it('accepts events, and a missing session', () => {
    expect(parse(pageLeave())).toMatchObject({ source: 'event', event_name: 'page_leave', duration_ms: 5000, scroll_pct: 80 })
    expect(parse({ type: 'event', name: 'contact_click', path: '/' })).toMatchObject({ event_name: 'contact_click', session_id: null })
  })
  it.each<[string, Record<string, unknown>]>([
    ['an unknown type', pageview({ type: 'request' })],
    ['an unknown event', pageLeave({ name: 'purchase' })],
    ['a pageview with an event name', pageview({ name: 'page_leave' })],
    ['a server-side field', pageview({ ip: '1.1.1.1' })],
    ['is_bot', pageview({ is_bot: false })],
    ['a bad session id', pageview({ sessionId: 'abc' })],
    ['a missing path', pageview({ path: undefined })],
    ['a relative path', pageview({ path: 'work' })],
    ['a numeric referrer', pageview({ referrer: 5 })],
    ['a text size', pageview({ screenW: '1920' })],
    ['a huge size', pageview({ viewportW: 20_001 })],
    ['a negative duration', pageLeave({ durationMs: -1 })],
    ['a duration over a day', pageLeave({ durationMs: 86_400_001 })],
    ['a fractional duration', pageLeave({ durationMs: 1.5 })],
    ['a missing scroll depth', pageLeave({ scrollPct: undefined })],
    ['scroll depth over 100', pageLeave({ scrollPct: 101 })],
  ])('refuses %s', (_label, input) => expect(parse(input)).toBeNull())
})

describe('createVisitHandler', () => {
  function setup({ environment = 'production', insert = async () => {} }: { environment?: VisitEnvironment | null; insert?: (row: VisitRow) => Promise<void> } = {}) {
    const tasks: Array<() => Promise<void>> = []
    const save = vi.fn(insert)
    const handler = createVisitHandler({ environment, insert: save, allowedOrigins: [ORIGIN], defer: (task) => void tasks.push(task) })
    return { save, handler, flush: () => Promise.all(tasks.map((task) => task())) }
  }
  const request = (payload: unknown, headers: Record<string, string> = {}, method = 'POST') =>
    new Request(`${ORIGIN}/api/visit`, {
      method,
      headers: { 'content-type': 'application/json', origin: ORIGIN, 'x-forwarded-for': IP, 'user-agent': CHROME, ...headers },
      body: method === 'GET' ? undefined : typeof payload === 'string' ? payload : JSON.stringify(payload),
    })

  it.each(['production', 'preview'] as const)('%s: answers 204 first, then saves', async (environment) => {
    const { handler, save, flush } = setup({ environment })
    const response = await handler(request(pageview()))
    expect(response.status).toBe(204)
    expect(save).not.toHaveBeenCalled()
    await flush()
    expect(save).toHaveBeenCalledTimes(1)
    expect(save.mock.calls[0][0]).toMatchObject({ environment, source: 'pageview', path: '/work', ip: IP, browser: 'Chrome' })
  })
  it('local development: 204, nothing saved', async () => {
    const { handler, save, flush } = setup({ environment: null })
    expect((await handler(request(pageview()))).status).toBe(204)
    await flush()
    expect(save).not.toHaveBeenCalled()
  })
  it('a failed insert still answers 204 and keeps the address out of the log', async () => {
    const { handler, flush } = setup({ insert: async () => Promise.reject(Object.assign(new Error(`Failing row contains (${IP})`), { code: '23514' })) })
    expect((await handler(request(pageview()))).status).toBe(204)
    await expect(flush()).resolves.toBeDefined()
    expect(JSON.stringify(log.mock.calls)).toContain('23514')
    expect(JSON.stringify(log.mock.calls)).not.toContain(IP)
  })
  it('rejects bad requests with the right status', async () => {
    const { handler, save, flush } = setup()
    const status = async (r: Request) => (await handler(r)).status
    expect(await status(request(null, {}, 'GET'))).toBe(405)
    expect(await status(request(pageview(), { 'content-type': 'text/plain' }))).toBe(415)
    expect(await status(request(pageview({ referrer: 'x'.repeat(MAX_VISIT_BYTES) })))).toBe(413)
    expect(await status(request(pageview(), { origin: `${ORIGIN}.attacker.com` }))).toBe(403)
    expect(await status(request('{nope'))).toBe(400)
    expect(await status(request('[1]'))).toBe(400)
    expect(await status(request(pageview({ extra: 1 })))).toBe(400)
    await flush()
    expect(save).not.toHaveBeenCalled()
  })
})

describe('createRequestLogger', () => {
  const page = (url = `${ORIGIN}/work?utm_source=news&token=secret`, headers: Record<string, string> = {}) => ({
    method: 'GET',
    nextUrl: new URL(url),
    headers: new Headers({ 'sec-fetch-dest': 'document', 'x-forwarded-for': IP, referer: 'https://t.co/abc', ...headers }),
  })
  function setup(insert: (row: VisitRow) => Promise<void> = async () => {}, environment: VisitEnvironment | null = 'production') {
    const tasks: Array<Promise<unknown>> = []
    const save = vi.fn(insert)
    const logRequest = createRequestLogger({ environment: () => environment, insert: save, allowedOrigins: () => [ORIGIN] })
    return { save, tasks, run: (request = page()) => logRequest(request, (task) => void tasks.push(task)) }
  }

  it('saves one request row without the query string', () => {
    const { save, tasks, run } = setup()
    run()
    expect(tasks).toHaveLength(1)
    expect(save.mock.calls[0][0]).toMatchObject({ source: 'request', event_name: null, environment: 'production', path: '/work', referrer_host: 't.co', utm_source: 'news', ip: IP })
    expect(JSON.stringify(save.mock.calls)).not.toContain('secret')
  })
  it('ignores our own referrer, on the site or on a preview address', () => {
    const { save, run } = setup()
    run(page(undefined, { referer: `${ORIGIN}/` }))
    run(page('https://x.vercel.app/', { referer: 'https://x.vercel.app/work' }))
    expect(save.mock.calls.map(([row]) => row.referrer_host)).toEqual([null, null])
  })
  it('does nothing in local development or for a prefetch', () => {
    const local = setup(undefined, null)
    local.run()
    const { save, run } = setup()
    run(page(undefined, { 'sec-purpose': 'prefetch' }))
    expect(local.save).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })
  it('returns at once, even when the insert never finishes', () => {
    const { run } = setup(() => new Promise(() => {}))
    expect(run()).toBeUndefined()
  })
  it('swallows a failed insert and a synchronous failure', async () => {
    const failing = setup(async () => Promise.reject(new Error(IP)))
    failing.run()
    await expect(Promise.all(failing.tasks)).resolves.toBeDefined()
    const throwing = setup(() => {
      throw new Error(IP)
    })
    expect(() => throwing.run()).not.toThrow()
    expect(log).toHaveBeenCalledTimes(2)
    expect(JSON.stringify(log.mock.calls)).not.toContain(IP)
  })
})

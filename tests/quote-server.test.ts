import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_BODY_BYTES,
  checkSpam,
  createQuoteHandler,
  hashIp,
  rateLimitDecision,
  sanitiseBrief,
  type NewQuoteRow,
  type QuoteDb,
  type QuoteHandlerDeps,
} from '@/lib/quote-server'

const NOW = 1_800_000_000_000
const ORIGIN = 'https://www.northstackgh.tech'

const body = (over: Record<string, unknown> = {}) => ({
  services: ['Website'],
  features: ['Bookings'],
  budget: '',
  timeline: 'ASAP',
  about: 'A site',
  references: '',
  name: 'Ama Mensah',
  business: 'Ama Foods',
  whatsapp: '024 412 3456',
  email: 'ama@example.com',
  replyBy: 'WhatsApp',
  company_site: '',
  elapsedMs: 60_000,
  ...over,
})

const request = (payload: unknown, headers: Record<string, string | null> = {}, method = 'POST') => {
  const all: Record<string, string | null> = {
    'content-type': 'application/json',
    origin: ORIGIN,
    'x-forwarded-for': '41.1.2.3, 10.0.0.1',
    ...headers,
  }
  return new Request(`${ORIGIN}/api/quote`, {
    method,
    headers: Object.entries(all).filter((entry): entry is [string, string] => entry[1] !== null),
    body: method === 'GET' ? undefined : typeof payload === 'string' ? payload : JSON.stringify(payload),
  })
}

function setup(over: { db?: Partial<QuoteDb>; mailer?: QuoteHandlerDeps['mailer'] } = {}) {
  const tasks: Array<() => Promise<void>> = []
  const db = {
    countSince: vi.fn(async (_hash: string, _since: Date) => 0),
    insert: vi.fn(async (_row: NewQuoteRow) => ({ id: 'row-id', reference: 'NS-Q-0042' })),
    recordEmail: vi.fn(async () => {}),
    ...over.db,
  }
  const mailer = vi.fn(over.mailer ?? (async () => ({ ok: true as const })))
  const handler = createQuoteHandler({
    db,
    mailer,
    now: () => NOW,
    salt: 'salt',
    allowedOrigins: [ORIGIN],
    siteUrl: ORIGIN,
    notifyTo: () => 'studio@example.com',
    defer: (task) => void tasks.push(task),
  })
  return { db, mailer, handler, flush: () => Promise.all(tasks.map((task) => task())) }
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe('sanitiseBrief', () => {
  it('trims, collapses control characters and caps lengths', () => {
    const b = sanitiseBrief(body({ name: '  Ama\u0000\r\nMensah ', budget: 'x'.repeat(500), business: 'y'.repeat(500), about: 'one\r\n\u0007two\n\n\n\nthree' }))
    expect(b.name).toBe('Ama Mensah')
    expect(b.budget).toHaveLength(120)
    expect(b.business).toHaveLength(160)
    expect(b.about).toBe('one\n two\n\nthree')
  })
  it('keeps only known services, features, timeline and reply-by', () => {
    const b = sanitiseBrief(body({ services: ['Website', 'Hacking', 4, 'Website'], features: 'Bookings', timeline: 'Yesterday', replyBy: 'Pigeon' }))
    expect(b).toMatchObject({ services: ['Website'], features: [], timeline: '', replyBy: 'WhatsApp' })
  })
  it('survives missing and wrongly typed fields', () => {
    expect(sanitiseBrief({ name: { a: 1 }, about: 5 })).toMatchObject({ name: '', about: '', services: [] })
  })
  it('never leaves half of a split emoji behind when capping', () => {
    expect(sanitiseBrief(body({ name: `${'x'.repeat(119)}😀` })).name.isWellFormed()).toBe(true)
  })
})

describe('rateLimitDecision', () => {
  it('limits above 3 in ten minutes or above 10 in a day', () => {
    expect(rateLimitDecision({ tenMinutes: 3, day: 10 })).toBe('allow')
    expect(rateLimitDecision({ tenMinutes: 4, day: 4 })).toBe('limit')
    expect(rateLimitDecision({ tenMinutes: 0, day: 11 })).toBe('limit')
  })
})

describe('checkSpam', () => {
  const MAX = 6 * 60 * 60 * 1000
  it.each([
    [{ company_site: 'http://x', elapsedMs: 60_000 }, { drop: 'honeypot', signals: [] }],
    [{ company_site: '', elapsedMs: 2999 }, { drop: 'too_fast', signals: [] }],
    [{ company_site: '', elapsedMs: -5 }, { drop: 'too_fast', signals: [] }],
    [{ company_site: '', elapsedMs: 3000 }, { drop: null, signals: [] }],
    [{ company_site: '', elapsedMs: MAX }, { drop: null, signals: [] }],
    [{ company_site: '', elapsedMs: MAX + 1 }, { drop: null, signals: ['slow_or_missing_timer'] }],
    [{ company_site: '', elapsedMs: 4000.5 }, { drop: null, signals: ['slow_or_missing_timer'] }],
  ])('%j → %j', (input, expected) => {
    expect(checkSpam(input)).toEqual(expected)
  })
})

describe('createQuoteHandler', () => {
  it('saves once, returns only the reference, then emails and records it', async () => {
    const { handler, db, mailer, flush } = setup()
    const response = await handler(request(body()))
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ reference: 'NS-Q-0042' })
    expect(db.insert).toHaveBeenCalledTimes(1)
    const row = vi.mocked(db.insert).mock.calls[0][0]
    expect(row).toMatchObject({ whatsapp: '+233244123456', reference_links: '', reply_by: 'WhatsApp', ip_hash: hashIp('41.1.2.3', 'salt') })
    expect(JSON.stringify(row)).not.toContain('41.1.2.3')
    expect(mailer).not.toHaveBeenCalled()
    await flush()
    expect(mailer).toHaveBeenCalledTimes(2)
    const at = new Date(NOW).toISOString()
    expect(db.recordEmail).toHaveBeenCalledWith('row-id', { notified_at: at, confirmation_sent_at: at, email_error: null })
  })
  it('sends no confirmation without a client email', async () => {
    const { handler, mailer, flush } = setup()
    await handler(request(body({ email: '' })))
    await flush()
    expect(mailer).toHaveBeenCalledTimes(1)
  })
  it.each([
    ['honeypot', { company_site: 'https://spam.example' }],
    ['too fast', { elapsedMs: 2999 }],
  ])('%s: fake 201, nothing saved or sent', async (_label, over) => {
    const { handler, db, mailer, flush } = setup()
    const response = await handler(request(body(over)))
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ reference: null })
    await flush()
    expect(db.insert).not.toHaveBeenCalled()
    expect(mailer).not.toHaveBeenCalled()
  })
  it('saves a brief sent after exactly 3 seconds, with no signals', async () => {
    const { handler, db } = setup()
    expect(await (await handler(request(body({ elapsedMs: 3000 })))).json()).toEqual({ reference: 'NS-Q-0042' })
    expect(vi.mocked(db.insert).mock.calls[0][0].spam_signals).toEqual([])
  })
  // NaN becomes null in JSON; undefined leaves the field out.
  it.each([1e12, undefined, NaN, 'soon'])('saves and flags a brief with elapsedMs %s', async (elapsedMs) => {
    const { handler, db } = setup()
    expect(await (await handler(request(body({ elapsedMs })))).json()).toEqual({ reference: 'NS-Q-0042' })
    expect(vi.mocked(db.insert).mock.calls[0][0].spam_signals).toEqual(['slow_or_missing_timer'])
  })
  it('rejects bad requests with the right status', async () => {
    const { handler, db } = setup()
    const status = async (r: Request) => (await handler(r)).status
    expect(await status(request(null, {}, 'GET'))).toBe(405)
    expect(await status(request(body(), { 'content-type': 'text/plain' }))).toBe(415)
    expect(await status(request(body(), { origin: 'https://evil.example' }))).toBe(403)
    expect(await status(request(body(), { origin: `${ORIGIN}.attacker.com` }))).toBe(403)
    expect(await status(request(body(), { origin: 'null' }))).toBe(403)
    expect(await status(request(body(), { origin: null }))).toBe(403)
    expect(await status(request('{nope'))).toBe(400)
    expect(await status(request('[1]'))).toBe(400)
    expect(db.insert).not.toHaveBeenCalled()
  })
  it('returns 413 from the header or from the real size', async () => {
    const { handler } = setup()
    expect((await handler(request(body(), { 'content-length': String(MAX_BODY_BYTES + 1) }))).status).toBe(413)
    // Multi-byte text: under the limit in characters, over it in bytes.
    expect((await handler(request(body({ about: '€'.repeat(6000) }), { 'content-length': '10' }))).status).toBe(413)
  })
  it('returns 422 with field errors', async () => {
    const { handler, db } = setup()
    const response = await handler(request(body({ name: '', whatsapp: '123', services: ['Nope'] })))
    expect(response.status).toBe(422)
    expect(Object.keys((await response.json()).errors).sort()).toEqual(['name', 'services', 'whatsapp'])
    expect(db.insert).not.toHaveBeenCalled()
  })
  it('returns 429 over the limit, counting the right windows', async () => {
    const countSince = vi.fn(async (_hash: string, since: Date) => (since.getTime() === NOW - 600_000 ? 4 : 5))
    const { handler, db } = setup({ db: { countSince } })
    expect((await handler(request(body()))).status).toBe(429)
    expect(countSince.mock.calls.map(([, since]) => NOW - since.getTime()).sort((a, b) => a - b)).toEqual([600_000, 86_400_000])
    expect(db.insert).not.toHaveBeenCalled()
  })
  it('hides database errors and keeps personal data out of the log', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { handler, mailer, flush } = setup({
      db: { insert: vi.fn(async () => Promise.reject(Object.assign(new Error('Failing row contains (Ama Mensah)'), { code: '23514' }))) },
    })
    const response = await handler(request(body()))
    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ error: 'server' })
    await flush()
    expect(mailer).not.toHaveBeenCalled()
    expect(JSON.stringify(log.mock.calls)).toContain('23514')
    expect(JSON.stringify(log.mock.calls)).not.toContain('Ama')
  })
  it('still returns 201 when the mailer fails or throws, and records why', async () => {
    let calls = 0
    const { handler, db, flush } = setup({
      mailer: async () => {
        calls += 1
        if (calls === 1) return { ok: false, error: 'HTTP 401' }
        throw new Error('boom')
      },
    })
    expect((await handler(request(body()))).status).toBe(201)
    await flush()
    expect(db.recordEmail).toHaveBeenCalledWith('row-id', {
      notified_at: null,
      confirmation_sent_at: null,
      email_error: 'Notification: HTTP 401 | Confirmation: boom',
    })
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyBrief, formatBrief, normaliseGhanaMobile, submitBrief, validateBrief, type QuoteBrief } from '@/lib/quote'

const valid: QuoteBrief = { ...emptyBrief, name: 'Ama Mensah', whatsapp: '024 412 3456' }

describe('validateBrief', () => {
  it('accepts a minimal brief', () => {
    expect(validateBrief(valid)).toEqual({})
  })
  it('flags every missing or malformed field', () => {
    const errors = validateBrief({ ...valid, services: [], name: '  ', whatsapp: '', email: 'nope' })
    expect(Object.keys(errors).sort()).toEqual(['email', 'name', 'services', 'whatsapp'])
  })
  it('flags text over the limits', () => {
    const errors = validateBrief({ ...valid, about: 'x'.repeat(1501), references: 'x'.repeat(501) })
    expect(Object.keys(errors).sort()).toEqual(['about', 'references'])
  })
})

describe('normaliseGhanaMobile', () => {
  it.each([
    ['0244123456', '+233244123456'],
    ['+233244123456', '+233244123456'],
    ['233244123456', '+233244123456'],
    ['024 412-3456', '+233244123456'],
    ['+233 (24) 412 3456', '+233244123456'],
  ])('%s → %s', (input, expected) => {
    expect(normaliseGhanaMobile(input)).toBe(expected)
  })
  it.each(['024412345', '02441234567', '+447911123456', '', 'call me'])('rejects %j', (input) => {
    expect(normaliseGhanaMobile(input)).toBeNull()
  })
})

describe('formatBrief', () => {
  it('skips empty fields', () => {
    const text = formatBrief(valid)
    expect(text).toContain('Services: Website')
    expect(text).toContain('WhatsApp: +233244123456')
    expect(text).not.toMatch(/Budget|Timeline|Business|Email:|References|Reference:/)
  })
  it('includes the reference when there is one', () => {
    expect(formatBrief(valid, 'NS-Q-0007')).toContain('Reference: NS-Q-0007')
  })
})

describe('submitBrief', () => {
  afterEach(() => vi.unstubAllGlobals())
  const payload = { ...valid, company_site: '', elapsedMs: 9000 }
  const respond = (status: number, body: unknown) => {
    const fetcher = vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }))
    vi.stubGlobal('fetch', fetcher)
    return fetcher
  }

  it('returns the reference on 201 and sends the spam-check fields', async () => {
    const fetcher = respond(201, { reference: 'NS-Q-0007' })
    expect(await submitBrief(payload)).toEqual({ ok: true, channel: 'saved', reference: 'NS-Q-0007' })
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/quote')
    expect(JSON.parse(init.body as string)).toMatchObject({ company_site: '', elapsedMs: 9000, name: 'Ama Mensah' })
  })
  it('reports a success without a reference as saved', async () => {
    respond(201, { reference: null })
    expect(await submitBrief(payload)).toEqual({ ok: true, channel: 'saved', reference: null })
  })
  it('maps 429, 422 and other failures', async () => {
    respond(429, { error: 'rate_limited' })
    expect(await submitBrief(payload)).toEqual({ ok: false, reason: 'rate_limited' })
    respond(422, { errors: { name: 'Enter your name.', bogus: 'x' } })
    expect(await submitBrief(payload)).toEqual({ ok: false, reason: 'invalid', errors: { name: 'Enter your name.' } })
    respond(500, '<html>')
    expect(await submitBrief(payload)).toEqual({ ok: false, reason: 'server' })
  })
  it('treats an unusable 201 or 422 as a server failure, so the visitor still gets the handoff', async () => {
    respond(201, '<html>')
    expect(await submitBrief(payload)).toEqual({ ok: false, reason: 'server' })
    respond(422, {})
    expect(await submitBrief(payload)).toEqual({ ok: false, reason: 'server' })
  })
  it('reports a failed request as network', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))))
    expect(await submitBrief(payload)).toEqual({ ok: false, reason: 'network' })
  })
})

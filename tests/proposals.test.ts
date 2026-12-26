import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import sitemap from '@/app/sitemap'
import { metadata } from '@/app/proposals/[slug]/page'
import { navItems } from '@/lib/data'
import { emptyAnswers, fieldsOf, fileProblem, formatAnswers, parseAnswers, restoreDraft, type Answers } from '@/lib/proposal-forms'
import { createFilesHandler, createSubmitHandler, matchesType, type ProposalDb, type SubmitDeps } from '@/lib/proposal-server'

vi.mock('@/components/public/archive-shell', () => ({ PageFrame: () => null }))

const ORIGIN = 'https://www.northstackgh.tech'
const SLUG = 'crypto-and-legal-2026'
const ID = '3f2b8a52-6d1e-4c55-9f0a-0d4e2b7c9a11'

const crypto: Answers = {
  ...emptyAnswers('crypto_academic'),
  school: 'University of Ghana',
  course: 'CS 400',
  supervisor: 'Dr Mensah',
  deadline: '2027-05-01',
  writtenReport: 'Yes',
  testnetAgreed: true,
  plans: [{ name: 'Starter', min: '0.001', max: '0.01' }, { name: '', min: '', max: '' }],
  demo: 'Live demo link',
  budget: 'Not sure yet',
  payment: '50% upfront, 50% on delivery',
}
const legal: Answers = {
  ...emptyAnswers('legal_site'),
  lawyerName: 'Kofi Owusu',
  callYear: '2008',
  firmName: 'Owusu Chambers',
  officeAddress: 'Osu, Accra',
  phone: '030 212 3456',
  whatsapp: '+233 24 123 4567',
  email: 'kofi@example.com',
  practiceAreas: ['Land', '', 'Family'],
  consultationModes: ['Phone'],
  requestDestinations: ['Email'],
  complianceAgreed: true,
  launchDate: '2027-03-01',
  maintainer: 'Office staff',
}
const errorsOf = (type: 'crypto_academic' | 'legal_site', answers: unknown) => {
  const result = parseAnswers(type, answers)
  return result.ok ? {} : result.errors
}

describe('answers', () => {
  it('accepts complete forms and drops blank rows', () => {
    const a = parseAnswers('crypto_academic', crypto)
    expect(a.ok && a.answers.plans).toEqual([{ name: 'Starter', min: '0.001', max: '0.01' }])
    const b = parseAnswers('legal_site', legal)
    expect(b.ok && b.answers.practiceAreas).toEqual(['Land', 'Family'])
  })
  it.each(['crypto_academic', 'legal_site'] as const)('flags exactly the required fields of an empty %s form', (type) => {
    const required = fieldsOf(type).filter((field) => field.required).map((field) => field.key)
    expect(Object.keys(errorsOf(type, emptyAnswers(type))).sort()).toEqual(required.sort())
  })
  it('refuses unknown keys, unknown options and no testnet agreement', () => {
    expect(parseAnswers('crypto_academic', { ...crypto, wallet: 'bc1' }).ok).toBe(false)
    expect(errorsOf('crypto_academic', { ...crypto, demo: 'Mainnet' })).toHaveProperty('demo')
    expect(errorsOf('crypto_academic', { ...crypto, testnetAgreed: false })).toHaveProperty('testnetAgreed')
  })
  it('checks plan amounts and other payment terms', () => {
    const withPlan = (min: string, max: string) => errorsOf('crypto_academic', { ...crypto, plans: [{ name: 'A', min, max }] })
    expect(withPlan('1', '0.5').plans).toMatch(/Plan 1/)
    expect(withPlan('abc', '1').plans).toMatch(/numbers/)
    expect(withPlan('0', '0')).toHaveProperty('plans')
    expect(errorsOf('crypto_academic', { ...crypto, payment: 'Other' })).toHaveProperty('paymentOther')
  })
  it('removes characters Postgres refuses', () => {
    const result = parseAnswers('legal_site', { ...legal, bio: 'one\u0000\ud800\r\ntwo' })
    expect(result.ok && result.answers.bio).toBe('one \ntwo')
  })
  it('restores a draft and ignores values of the wrong shape', () => {
    expect(restoreDraft('crypto_academic', crypto)).toEqual(crypto)
    expect(restoreDraft('crypto_academic', { school: 4, plans: [null], emails: 'x', extra: 1 })).toEqual(emptyAnswers('crypto_academic'))
    expect(restoreDraft('legal_site', null)).toEqual(emptyAnswers('legal_site'))
  })
  it('formats answers as text', () => {
    const text = formatAnswers('crypto_academic', crypto)
    expect(text).toContain('1. Starter: 0.001 to 0.01 tBTC')
    expect(text).toContain('How will you present it?: Live demo link')
  })
})

describe('files', () => {
  it('checks field, type and size', () => {
    const check = (over: object) => fileProblem('crypto_academic', { field: 'briefFile', name: 'a.PDF', size: 10, ...over })
    expect(check({})).toBeNull()
    expect(check({ name: 'a.exe' })).toMatch(/file types/)
    expect(check({ size: 10 * 1024 * 1024 + 1 })).toMatch(/10 MB/)
    expect(check({ size: 0 })).toMatch(/empty/)
    expect(check({ field: 'school' })).not.toBeNull()
    expect(check({ field: 'logoFile' })).toMatch(/file types/)
  })
  it('reads the real type from the first bytes', () => {
    expect(matchesType(new TextEncoder().encode('%PDF-1.7'), 'application/pdf')).toBe(true)
    expect(matchesType(new TextEncoder().encode('<script>'), 'image/png')).toBe(false)
  })
})

/* ---------- Handlers ---------- */

function setup(over: Partial<ProposalDb> = {}, mailer: SubmitDeps['mailer'] = async () => ({ ok: true })) {
  const tasks: Array<() => Promise<void>> = []
  const db = {
    countSince: vi.fn(async () => 0),
    insert: vi.fn(async () => ({ id: ID, reference: 'NS-2026-0001' })),
    recordEmail: vi.fn(async () => {}),
    createUpload: vi.fn(async () => 'https://storage.example/upload'),
    pendingFiles: vi.fn(async () => []),
    download: vi.fn(async () => null),
    markStored: vi.fn(async () => {}),
    discard: vi.fn(async () => {}),
    ...over,
  }
  const mail = vi.fn(mailer)
  const submit = createSubmitHandler({
    db,
    mailer: mail,
    now: () => 1_800_000_000_000,
    salt: 'salt',
    allowedOrigins: [ORIGIN],
    notifyTo: () => 'studio@example.com',
    defer: (task) => void tasks.push(task),
  })
  return { db, mail, submit, files: createFilesHandler({ db, allowedOrigins: [ORIGIN] }), flush: () => Promise.all(tasks.map((task) => task())) }
}
const post = (body: unknown, origin = ORIGIN) =>
  new Request(`${ORIGIN}/api/proposals`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, 'x-forwarded-for': '41.1.2.3' },
    body: JSON.stringify(body),
  })
const payload = (over: object = {}) => ({ slug: SLUG, type: 'crypto_academic', answers: crypto, files: [], company_site: '', ...over })

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe('submit handler', () => {
  it('saves, returns a reference and upload addresses, and emails the answers', async () => {
    const t = setup()
    const response = await t.submit(post(payload({ files: [{ field: 'briefFile', name: 'brief.pdf', size: 99 }] })))
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ reference: 'NS-2026-0001', uploads: [{ field: 'briefFile' }] })
    expect(t.db.insert).toHaveBeenCalledWith(expect.objectContaining({ project_type: 'crypto_academic', ip_hash: expect.not.stringContaining('41.1') }))
    await t.flush()
    expect(t.mail).toHaveBeenCalledWith(expect.objectContaining({ to: 'studio@example.com', text: expect.stringContaining('University of Ghana') }))
    expect(t.db.recordEmail).toHaveBeenCalledWith(ID, expect.objectContaining({ email_error: null }))
  })
  it('keeps the submission when the email or an upload address fails', async () => {
    const t = setup({ createUpload: async () => Promise.reject(new Error('storage down')) }, async () => ({ ok: false, error: 'Brevo 401' }))
    const response = await t.submit(post(payload({ files: [{ field: 'briefFile', name: 'brief.pdf', size: 99 }] })))
    expect(await response.json()).toMatchObject({ reference: 'NS-2026-0001', uploads: [] })
    await t.flush()
    expect(t.db.recordEmail).toHaveBeenCalledWith(ID, { notified_at: null, email_error: 'Brevo 401' })
  })
  it.each([
    ['another origin', payload(), 'https://evil.example', 403],
    ['unknown envelope keys', payload({ admin: true }), ORIGIN, 400],
    ['an unknown proposal', payload({ slug: 'nope' }), ORIGIN, 404],
    ['invalid answers', payload({ answers: {} }), ORIGIN, 422],
    ['a bad file type', payload({ files: [{ field: 'briefFile', name: 'x.exe', size: 1 }] }), ORIGIN, 422],
  ])('refuses %s', async (_name, body, origin, status) => {
    const t = setup()
    expect((await t.submit(post(body, origin))).status).toBe(status)
    expect(t.db.insert).not.toHaveBeenCalled()
  })
  it('allows five an hour and drops the honeypot', async () => {
    expect((await setup({ countSince: async () => 4 }).submit(post(payload()))).status).toBe(201)
    expect((await setup({ countSince: async () => 5 }).submit(post(payload()))).status).toBe(429)
    const t = setup()
    expect(await (await t.submit(post(payload({ company_site: 'x' })))).json()).toEqual({ reference: null })
    expect(t.db.insert).not.toHaveBeenCalled()
  })
  it('reports a database failure', async () => {
    expect((await setup({ insert: async () => Promise.reject(new Error('down')) }).submit(post(payload()))).status).toBe(500)
  })
})

describe('files handler', () => {
  it('keeps real files, removes disguised ones and leaves missing ones pending', async () => {
    const pending = ['good', 'fake', 'missing'].map((name) => ({ id: name, field: name, path: name, mime: 'application/pdf' }))
    const bytes: Record<string, Uint8Array | null> = { good: new TextEncoder().encode('%PDF-1'), fake: new TextEncoder().encode('MZ'), missing: null }
    const t = setup({ pendingFiles: async () => pending, download: async (path) => bytes[path] })
    const response = await t.files(post({ submissionId: ID }))
    expect(await response.json()).toEqual({ stored: ['good'] })
    expect(t.db.markStored).toHaveBeenCalledExactlyOnceWith('good', 6)
    expect(t.db.discard).toHaveBeenCalledExactlyOnceWith(pending[1])
    expect((await t.files(post({ submissionId: 'x' }))).status).toBe(400)
  })
})

describe('visibility', () => {
  it('is unlisted: not indexed, not in the sitemap, not in the navigation', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false })
    expect(JSON.stringify(sitemap())).not.toContain('proposals')
    expect(JSON.stringify(navItems)).not.toContain('proposals')
  })
})

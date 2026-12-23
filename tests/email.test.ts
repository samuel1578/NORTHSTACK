import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendEmail } from '@/lib/email/brevo'
import { adminNotification, clientConfirmation, escapeHtml, type EmailBrief } from '@/lib/email/templates'

const brief: EmailBrief = {
  id: 'abc',
  reference: 'NS-Q-0042',
  services: ['Website'],
  features: [],
  budget: 'GHS 5k & up',
  timeline: 'ASAP',
  about: 'Line one\n<img src=x onerror=alert(1)>',
  references: '',
  name: '<script>alert("x")</script>',
  business: 'Salt & Pepper',
  whatsapp: '+233244123456',
  email: 'ama@example.com',
  replyBy: 'WhatsApp',
}
const siteUrl = 'https://www.northstackgh.tech'

describe('templates', () => {
  it('escapes HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;')
  })
  it.each([
    ['admin', adminNotification(brief, siteUrl)],
    ['client', clientConfirmation(brief)],
  ])('%s email escapes user input and has a text version', (_label, mail) => {
    expect(mail.html).not.toMatch(/<script|<img/)
    expect(mail.html).toContain('&lt;script&gt;')
    expect(mail.html).toContain('NS-Q-0042')
    expect(mail.text).toContain('NS-Q-0042')
  })
  it('admin email has the subject, links and business name', () => {
    const mail = adminNotification({ ...brief, name: 'Ama' }, siteUrl)
    expect(mail.subject).toBe('New brief NS-Q-0042 — Ama · Salt & Pepper')
    expect(mail.html).toContain('Salt &amp; Pepper')
    expect(mail.html).toContain(`${siteUrl}/admin/inquiries/abc`)
    expect(mail.html).toContain('https://wa.me/233244123456?text=')
    expect(adminNotification({ ...brief, name: 'Ama', business: '' }, siteUrl).subject).toBe('New brief NS-Q-0042 — Ama')
  })
  it('client email has the subject and reply promise', () => {
    const mail = clientConfirmation(brief)
    expect(mail.subject).toBe("We've got your brief (NS-Q-0042)")
    expect(mail.text).toContain('Samuel will reply within one working day')
    expect(mail.text).toContain('https://wa.me/')
  })
})

describe('sendEmail', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })
  const mail = { to: 'a@example.com', subject: 's', html: 'h', text: 't', replyTo: 'b@example.com' }
  const env = () => {
    vi.stubEnv('BREVO_API_KEY', 'key')
    vi.stubEnv('BREVO_SENDER_EMAIL', 'briefs@example.com')
    vi.stubEnv('BREVO_SENDER_NAME', 'NorthStack')
  }

  it('posts to Brevo', async () => {
    env()
    const fetcher = vi.fn(async () => new Response('{}', { status: 201 }))
    vi.stubGlobal('fetch', fetcher)
    expect(await sendEmail(mail)).toEqual({ ok: true })
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.brevo.com/v3/smtp/email')
    expect(init.headers).toMatchObject({ 'api-key': 'key' })
    expect(JSON.parse(init.body as string)).toEqual({
      sender: { name: 'NorthStack', email: 'briefs@example.com' },
      to: [{ email: 'a@example.com' }],
      subject: 's',
      htmlContent: 'h',
      textContent: 't',
      replyTo: { email: 'b@example.com' },
    })
  })
  it('returns errors instead of throwing', async () => {
    vi.stubEnv('BREVO_API_KEY', '')
    expect(await sendEmail(mail)).toEqual({ ok: false, error: expect.stringContaining('BREVO_API_KEY') })
    env()
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ code: 'unauthorized', message: 'Key not found' }), { status: 401 })))
    expect(await sendEmail(mail)).toEqual({ ok: false, error: 'Brevo 401: Key not found' })
  })
  it('gives up after 8 seconds', async () => {
    env()
    vi.useFakeTimers()
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason)))))
    const result = sendEmail(mail)
    await vi.advanceTimersByTimeAsync(8000)
    expect(await result).toEqual({ ok: false, error: 'Brevo did not answer within 8 seconds' })
  })
})

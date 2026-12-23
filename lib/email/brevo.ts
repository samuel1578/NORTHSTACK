import 'server-only'
import { serverEnv } from '@/lib/env'

export type EmailMessage = { to: string; subject: string; html: string; text: string; replyTo?: string }
export type SendResult = { ok: true } | { ok: false; error: string }

const ENDPOINT = 'https://api.brevo.com/v3/smtp/email'
const TIMEOUT_MS = 8000

/** Sends one email through Brevo. Never throws: problems come back as `error`. */
export async function sendEmail({ to, subject, html, text, replyTo }: EmailMessage): Promise<SendResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'api-key': serverEnv.brevoApiKey(), 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: serverEnv.brevoSenderName(), email: serverEnv.brevoSenderEmail() },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
        ...(replyTo ? { replyTo: { email: replyTo } } : {}),
      }),
      signal: controller.signal,
    })
    if (response.ok) return { ok: true }
    const body: { message?: unknown } | null = await response.json().catch(() => null)
    const detail = typeof body?.message === 'string' ? body.message : 'request refused'
    return { ok: false, error: `Brevo ${response.status}: ${detail}`.slice(0, 240) }
  } catch (error) {
    if (controller.signal.aborted) return { ok: false, error: 'Brevo did not answer within 8 seconds' }
    return { ok: false, error: error instanceof Error ? error.message : 'Unknown error' }
  } finally {
    clearTimeout(timer)
  }
}

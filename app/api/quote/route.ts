import { after } from 'next/server'
import { sendEmail } from '@/lib/email/brevo'
import { serverEnv } from '@/lib/env'
import { createQuoteHandler, logFailure } from '@/lib/quote-server'
import { site } from '@/lib/site'
import { createQuoteDb } from './db'

export const runtime = 'nodejs'

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

function allowedOrigins(request: Request): string[] {
  const origins = [new URL(site.url).origin]
  const origin = request.headers.get('origin')
  if (process.env.NODE_ENV !== 'production' && origin && LOCAL_ORIGIN.test(origin)) origins.push(origin)
  return origins
}

export async function POST(request: Request) {
  try {
    const handle = createQuoteHandler({
      db: createQuoteDb(),
      mailer: sendEmail,
      now: Date.now,
      salt: serverEnv.quoteIpSalt(),
      allowedOrigins: allowedOrigins(request),
      siteUrl: site.url,
      notifyTo: serverEnv.quoteNotifyTo,
      defer: after,
    })
    return await handle(request)
  } catch (error) {
    // Usually a missing environment variable. Those messages name the variable, never its value.
    logFailure('setup', error)
    if (error instanceof Error) console.error(`[quote] ${error.message}`)
    return Response.json({ error: 'server' }, { status: 500 })
  }
}

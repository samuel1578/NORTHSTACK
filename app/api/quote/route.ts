import { after } from 'next/server'
import { sendEmail } from '@/lib/email/brevo'
import { allowedOrigins, serverEnv } from '@/lib/env'
import { createQuoteHandler, logFailure } from '@/lib/quote-server'
import { site } from '@/lib/site'
import { createQuoteDb } from './db'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const handle = createQuoteHandler({
      db: createQuoteDb(),
      mailer: sendEmail,
      now: Date.now,
      salt: serverEnv.quoteIpSalt(),
      allowedOrigins: allowedOrigins(),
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

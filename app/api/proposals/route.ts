import { after } from 'next/server'
import { sendEmail } from '@/lib/email/brevo'
import { allowedOrigins, serverEnv } from '@/lib/env'
import { createSubmitHandler, logProposalFailure } from '@/lib/proposal-server'
import { createProposalDb } from './db'

export async function POST(request: Request) {
  try {
    const handle = createSubmitHandler({
      db: createProposalDb(),
      mailer: sendEmail,
      now: Date.now,
      salt: serverEnv.quoteIpSalt(),
      allowedOrigins: allowedOrigins(),
      notifyTo: serverEnv.quoteNotifyTo,
      defer: after,
    })
    return await handle(request)
  } catch (error) {
    // Usually a missing environment variable. Those messages name the variable, never its value.
    logProposalFailure('setup', error)
    if (error instanceof Error) console.error(`[proposals] ${error.message}`)
    return Response.json({ error: 'server' }, { status: 500 })
  }
}

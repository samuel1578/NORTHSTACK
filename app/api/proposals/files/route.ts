import { allowedOrigins } from '@/lib/env'
import { createFilesHandler, logProposalFailure } from '@/lib/proposal-server'
import { createProposalDb } from '../db'

export async function POST(request: Request) {
  try {
    return await createFilesHandler({ db: createProposalDb(), allowedOrigins: allowedOrigins() })(request)
  } catch (error) {
    logProposalFailure('setup', error)
    if (error instanceof Error) console.error(`[proposals] ${error.message}`)
    return Response.json({ error: 'server' }, { status: 500 })
  }
}

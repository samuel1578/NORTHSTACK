import { after } from 'next/server'
import { allowedOrigins } from '@/lib/env'
import { visitEnvironment } from '@/lib/visits'
import { insertVisit } from '@/lib/visits-db'
import { createVisitHandler } from '@/lib/visits-server'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const handle = createVisitHandler({
    environment: visitEnvironment(),
    insert: insertVisit,
    allowedOrigins: allowedOrigins(),
    defer: after,
  })
  return handle(request)
}

import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server'
import { allowedOrigins } from '@/lib/env'
import { updateSession } from '@/lib/supabase/proxy'
import { safeDecode, visitEnvironment } from '@/lib/visits'
import { insertVisit } from '@/lib/visits-db'
import { createRequestLogger } from '@/lib/visits-server'

const logPageRequest = createRequestLogger({ environment: visitEnvironment, insert: insertVisit, allowedOrigins })

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl
  // The visit beacon is public and has no session to refresh.
  if (pathname === '/api/visit') return NextResponse.next()
  if (/^\/(admin|api)(\/|$)/.test(safeDecode(pathname))) return updateSession(request)

  // Public pages: no session and no Supabase settings needed. Logging runs in the background.
  logPageRequest(request, (task) => event.waitUntil(task))
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/:path*',
    // Public pages, including unknown paths, so 404s are logged. Not files, prefetches or in-app data requests:
    // Next.js hides the last two headers from the function above, so they can only be checked here.
    {
      source: '/((?!(?:admin|api|_next|_vercel)(?:/|$)|.*\\.[^/]+$).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'rsc' },
      ],
    },
  ],
}

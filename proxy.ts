import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/proxy'

export function proxy(request: NextRequest) {
  return updateSession(request)
}

// Only these paths, so static assets and public pages never go through it.
export const config = {
  matcher: ['/admin/:path*', '/api/:path*'],
}

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { adminRedirect } from '@/lib/admin-paths'
import { publicEnv } from '@/lib/env-public'

/** Refreshes the session cookies and sends signed-out visitors to the login page. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })
  /** Tells CDNs not to cache a response that carries session cookies. */
  let cacheHeaders: Record<string, string> = {}

  const supabase = createServerClient(publicEnv.supabaseUrl(), publicEnv.supabasePublishableKey(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
        cacheHeaders = { ...cacheHeaders, ...headers }
        for (const [key, value] of Object.entries(cacheHeaders)) response.headers.set(key, value)
      },
    },
  })

  // Keep this directly after createServerClient: it verifies the token and refreshes it when needed.
  const { data } = await supabase.auth.getClaims()

  const target = adminRedirect(request.nextUrl.pathname, Boolean(data?.claims))
  if (!target) return response

  const redirect = NextResponse.redirect(new URL(target, request.url))
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie)
  for (const [key, value] of Object.entries(cacheHeaders)) redirect.headers.set(key, value)
  return redirect
}

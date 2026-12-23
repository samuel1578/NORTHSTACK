import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { publicEnv } from '@/lib/env-public'

/** Supabase as the signed-in user, limited by row-level security. Create a new one for every request. */
export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(publicEnv.supabaseUrl(), publicEnv.supabasePublishableKey(), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options)
        } catch {
          // Server Components cannot set cookies. proxy.ts refreshes the session, so this is safe to ignore.
        }
      },
    },
  })
}

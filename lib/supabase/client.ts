import { createBrowserClient } from '@supabase/ssr'
import { publicEnv } from '@/lib/env-public'

/** Supabase in Client Components: publishable key, limited by row-level security. */
export function createClient() {
  return createBrowserClient(publicEnv.supabaseUrl(), publicEnv.supabasePublishableKey())
}

import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { serverEnv } from '@/lib/env'
import { publicEnv } from '@/lib/env-public'

/**
 * Supabase with the secret key. It BYPASSES row-level security, so only app/api/quote may import it.
 * Admin pages use lib/supabase/server.ts.
 */
export function createAdminClient() {
  return createClient(publicEnv.supabaseUrl(), serverEnv.supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

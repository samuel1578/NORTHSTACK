import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { serverEnv } from '@/lib/env'
import { publicEnv } from '@/lib/env-public'

/**
 * Supabase with the secret key. It BYPASSES row-level security, so only the two public writers may import it:
 * app/api/quote (briefs) and lib/visits-db.ts (visits). Admin pages use lib/supabase/server.ts.
 */
export function createAdminClient() {
  return createClient(publicEnv.supabaseUrl(), serverEnv.supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

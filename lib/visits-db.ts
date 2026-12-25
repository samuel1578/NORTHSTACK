import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import type { VisitRow } from '@/lib/visits-server'

const TIMEOUT_MS = 5000

/** Adds one visit. The secret key may only INSERT here, so never chain .select() onto it: reading the row back is refused. */
export async function insertVisit(row: VisitRow): Promise<void> {
  // Without these, visits are skipped and the site carries on.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return
  const { error } = await createAdminClient().from('visit_events').insert(row).abortSignal(AbortSignal.timeout(TIMEOUT_MS))
  if (error) throw error
}

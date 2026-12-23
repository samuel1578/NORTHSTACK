import 'server-only'
import type { QuoteDb } from '@/lib/quote-server'
import { createAdminClient } from '@/lib/supabase/admin'

/** Quote storage with the secret key: the public form has no database access of its own. */
export function createQuoteDb(): QuoteDb {
  const supabase = createAdminClient()
  const table = () => supabase.from('quote_requests')
  return {
    async countSince(ipHash, since) {
      const { count, error } = await table()
        .select('id', { count: 'exact', head: true })
        .eq('ip_hash', ipHash)
        .gte('created_at', since.toISOString())
      if (error) throw error
      // A failed HEAD request can come back without a parsed error, so a missing count is a failure too.
      if (count === null) throw new Error('No count returned')
      return count
    },
    async insert(row) {
      const { data, error } = await table().insert(row).select('id, reference').single()
      if (error) throw error
      return data
    },
    async recordEmail(id, status) {
      const { error } = await table().update(status).eq('id', id)
      if (error) throw error
    },
  }
}

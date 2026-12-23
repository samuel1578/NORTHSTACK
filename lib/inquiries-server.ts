import 'server-only'
import { cache } from 'react'
import {
  INQUIRY_COLUMNS,
  LIST_COLUMNS,
  PAGE_SIZE,
  searchFilter,
  type Inquiry,
  type InquiryListItem,
  type ListParams,
} from '@/lib/inquiries'
import { getAdmin, requireAdmin } from '@/lib/supabase/require-admin'

/* Inbox queries. They run as the signed-in admin, so row-level security applies. */

/** Briefs still marked new, or null when the count is unavailable. Cached, so one request asks once. */
export const countNewInquiries = cache(async (): Promise<number | null> => {
  const admin = await getAdmin()
  if (!admin) return null
  const { count, error } = await admin.supabase
    .from('quote_requests')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'new')
  if (error) console.error('[inquiries] count failed', { code: error.code })
  return error ? null : count
})

/** One page of the inbox, newest first. Null when the page number is past the end. */
export async function listInquiries({ filter, q, page }: ListParams): Promise<{ rows: InquiryListItem[]; total: number } | null> {
  const { supabase } = await requireAdmin()
  let query = supabase.from('quote_requests').select(LIST_COLUMNS, { count: 'exact' })
  query = filter === 'active' ? query.not('status', 'in', '(spam,archived)') : query.eq('status', filter)
  if (q) query = query.or(searchFilter(q))
  const from = (page - 1) * PAGE_SIZE
  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .order('id')
    .range(from, from + PAGE_SIZE - 1)
  // PostgREST answers "range not satisfiable" for an offset beyond the last row.
  if (error?.code === 'PGRST103') return null
  if (error) throw new Error(`Could not load inquiries (${error.code})`)
  return { rows: data as InquiryListItem[], total: count ?? 0 }
}

/** One brief, marked as seen the first time it is opened. Null when there is none. */
export async function openInquiry(id: string): Promise<Inquiry | null> {
  const { supabase } = await requireAdmin()
  const { data, error } = await supabase.from('quote_requests').select(INQUIRY_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw new Error(`Could not load the inquiry (${error.code})`)
  if (!data) return null
  const inquiry = data as Inquiry
  if (!inquiry.seen_at) {
    const { error: seenError } = await supabase
      .from('quote_requests')
      .update({ seen_at: new Date().toISOString() })
      .eq('id', id)
      .is('seen_at', null)
    if (seenError) console.error('[inquiries] seen_at update failed', { code: seenError.code })
  }
  return inquiry
}

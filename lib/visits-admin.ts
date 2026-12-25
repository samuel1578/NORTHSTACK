import 'server-only'
import { requireAdmin } from '@/lib/supabase/require-admin'
import { VISITS_PAGE_SIZE, countValues, periodStart, type VisitParams } from '@/lib/visits'

/* Queries for /admin/visitors. They run as the signed-in admin, so row-level security applies. */

/** Countries and referrers are counted from at most this many of the newest page views, not the whole table. */
export const SAMPLE_SIZE = 1000

type Filters = Pick<VisitParams, 'period' | 'environment' | 'hideBots'>
type Page<Row> = { rows: Row[]; hasMore: boolean }

export type VisitActivity = {
  id: number
  created_at: string
  source: 'request' | 'pageview' | 'event'
  event_name: 'page_leave' | 'contact_click' | null
  path: string
  ip: string | null
  country: string | null
  city: string | null
  referrer_host: string | null
  browser: string | null
  os: string | null
  device_type: string | null
  is_bot: boolean
  duration_ms: number | null
  scroll_pct: number | null
}
const ACTIVITY_COLUMNS =
  'id, created_at, source, event_name, path, ip, country, city, referrer_host, browser, os, device_type, is_bot, duration_ms, scroll_pct'

export type IpSummary = {
  ip: string
  first_seen: string
  last_seen: string
  requests: number
  pageviews: number
  sessions: number
  last_country: string | null
  last_city: string | null
  seen_as_bot: boolean
}
const IP_COLUMNS = 'ip, first_seen, last_seen, requests, pageviews, sessions, last_country, last_city, seen_as_bot'

/** One row more than a page is asked for, so "is there a next page" needs no count of the whole table. */
const pageRange = (page: number): [number, number] => [(page - 1) * VISITS_PAGE_SIZE, page * VISITS_PAGE_SIZE]
const toPage = <Row>(rows: Row[]): Page<Row> => ({ rows: rows.slice(0, VISITS_PAGE_SIZE), hasMore: rows.length > VISITS_PAGE_SIZE })

/** Separate totals. Page views and raw requests overlap, so they are never added together. */
export async function getVisitTotals(filters: Filters, now: number) {
  const { supabase } = await requireAdmin()
  const count = async (source: VisitActivity['source'], eventName?: string) => {
    let query = supabase
      .from('visit_events')
      .select('id', { count: 'exact', head: true })
      .eq('source', source)
      .eq('environment', filters.environment)
      .gte('created_at', periodStart(filters.period, now))
    if (eventName) query = query.eq('event_name', eventName)
    if (filters.hideBots) query = query.eq('is_bot', false)
    const { count: total, error } = await query
    // A failed HEAD request can come back without a parsed error, so a missing count is a failure too.
    if (error || total === null) throw new Error(`Could not count visits (${error?.code || 'no count'})`)
    return total
  }
  const [pageviews, requests, contactClicks] = await Promise.all([count('pageview'), count('request'), count('event', 'contact_click')])
  return { pageviews, requests, contactClicks }
}

/** Countries and referrers of the newest page views. */
export async function getVisitBreakdowns(filters: Filters, now: number) {
  const { supabase } = await requireAdmin()
  const newest = async (column: 'country' | 'referrer_host') => {
    let query = supabase
      .from('visit_events')
      .select(column)
      .eq('source', 'pageview')
      .eq('environment', filters.environment)
      .gte('created_at', periodStart(filters.period, now))
    if (filters.hideBots) query = query.eq('is_bot', false)
    // Only a visit's first page view can have an external referrer.
    if (column === 'referrer_host') query = query.not(column, 'is', null)
    const { data, error } = await query.order('created_at', { ascending: false }).limit(SAMPLE_SIZE)
    if (error) throw new Error(`Could not load visit breakdowns (${error.code})`)
    const values = (data as Array<Record<string, string | null>>).map((row) => row[column])
    return { top: countValues(values), isSample: values.length === SAMPLE_SIZE }
  }
  const [countries, referrers] = await Promise.all([newest('country'), newest('referrer_host')])
  return { countries, referrers }
}

/** One page of everything logged in the period, newest first. */
export async function listVisitActivity(filters: Filters, page: number, now: number): Promise<Page<VisitActivity>> {
  const { supabase } = await requireAdmin()
  let query = supabase
    .from('visit_events')
    .select(ACTIVITY_COLUMNS)
    .eq('environment', filters.environment)
    .gte('created_at', periodStart(filters.period, now))
  if (filters.hideBots) query = query.eq('is_bot', false)
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(...pageRange(page))
  if (error) throw new Error(`Could not load visit activity (${error.code})`)
  return toPage(data as VisitActivity[])
}

/** One page of the IP summary. The view covers every address still stored, whatever period is chosen. */
export async function listIpSummary({ environment, hideBots }: Filters, page: number): Promise<Page<IpSummary>> {
  const { supabase } = await requireAdmin()
  let query = supabase.from('visit_ip_summary').select(IP_COLUMNS).eq('environment', environment)
  if (hideBots) query = query.eq('seen_as_bot', false)
  const { data, error } = await query
    .order('last_seen', { ascending: false })
    .order('ip')
    .range(...pageRange(page))
  if (error) throw new Error(`Could not load the IP summary (${error.code})`)
  return toPage(data as IpSummary[])
}

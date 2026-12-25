import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'
import { Received } from '@/components/admin/inquiry-parts'
import { requireAdmin } from '@/lib/supabase/require-admin'
import {
  ENVIRONMENTS,
  PERIODS,
  countryName,
  formatDuration,
  parseVisitParams,
  visitorsUrl,
  type VisitParams,
} from '@/lib/visits'
import { SAMPLE_SIZE, getVisitBreakdowns, getVisitTotals, listIpSummary, listVisitActivity, type VisitActivity } from '@/lib/visits-admin'

export const metadata: Metadata = { title: 'Visitors' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const number = new Intl.NumberFormat('en-GB')

function FilterTabs({ label, options }: { label: string; options: Array<{ label: string; href: string; current: boolean }> }) {
  return (
    <nav className="admin-tabs" aria-label={label}>
      {options.map((option) => (
        <Link key={option.label} href={option.href} prefetch={false} aria-current={option.current ? 'page' : undefined}>
          {option.label}
        </Link>
      ))}
    </nav>
  )
}

function Table({ label, columns, children }: { label: string; columns: string[]; children: ReactNode }) {
  return (
    <div className="admin-table-scroll" role="region" aria-label={label} tabIndex={0}>
      <table className="admin-table">
        <caption className="visually-hidden">{label}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Pager({ label, page, hasMore, urlFor }: { label: string; page: number; hasMore: boolean; urlFor: (page: number) => string }) {
  if (page === 1 && !hasMore) return null
  return (
    <nav className="admin-pager" aria-label={label}>
      {page > 1 && (
        <Link href={urlFor(page - 1)} prefetch={false}>
          ← Newer
        </Link>
      )}
      <span>Page {page}</span>
      {hasMore && (
        <Link href={urlFor(page + 1)} prefetch={false}>
          Older →
        </Link>
      )}
    </nav>
  )
}

type Breakdown = Awaited<ReturnType<typeof getVisitBreakdowns>>['countries']

function BreakdownTable({ title, column, data, nameOf, empty }: { title: string; column: string; data: Breakdown; nameOf: (value: string | null) => string; empty: string }) {
  return (
    <section>
      <h2>{title}</h2>
      {data.top.length === 0 ? (
        <p className="admin-empty">{empty}</p>
      ) : (
        <table className="admin-table">
          <caption className="visually-hidden">{title} by page views</caption>
          <thead>
            <tr>
              <th scope="col">{column}</th>
              <th scope="col">Page views</th>
            </tr>
          </thead>
          <tbody>
            {data.top.map(({ value, count }) => (
              <tr key={value ?? ''}>
                <td className="admin-raw">{nameOf(value)}</td>
                <td>{number.format(count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {data.isSample && <p className="admin-note">Counted from the newest {number.format(SAMPLE_SIZE)} matching page views only.</p>}
    </section>
  )
}

const TYPE_LABELS = { request: 'Request', pageview: 'Page view', page_leave: 'Left page', contact_click: 'Contact click' }

function activityDetail(row: VisitActivity): string {
  if (row.event_name === 'page_leave') return `${formatDuration(row.duration_ms ?? 0)} · ${row.scroll_pct ?? 0}% scrolled`
  return row.referrer_host ? `From ${row.referrer_host}` : ''
}

const place = (city: string | null, country: string | null) => [city, countryName(country)].filter(Boolean).join(', ')

export default async function Visitors({ searchParams }: Props) {
  await requireAdmin()
  const params = parseVisitParams(await searchParams)
  const now = new Date().getTime()
  const [totals, breakdowns, activity, ips] = await Promise.all([
    getVisitTotals(params, now),
    getVisitBreakdowns(params, now),
    listVisitActivity(params, params.page, now),
    listIpSummary(params, params.ipPage),
  ])
  /** A changed filter starts both tables from their first page. */
  const filterUrl = (change: Partial<VisitParams>) => visitorsUrl({ ...params, page: 1, ipPage: 1, ...change })
  const periodLabel = `Last ${PERIODS.find(({ value }) => value === params.period)!.label}`

  return (
    <AdminShell title="Visitors">
      <AdminHeader eyebrow={`Traffic / ${periodLabel}`} title="Visitors" />

      <div className="admin-filters">
        <FilterTabs
          label="Period"
          options={PERIODS.map(({ value, label }) => ({ label, href: filterUrl({ period: value }), current: value === params.period }))}
        />
        <FilterTabs
          label="Environment"
          options={ENVIRONMENTS.map(({ value, label }) => ({ label, href: filterUrl({ environment: value }), current: value === params.environment }))}
        />
        <FilterTabs
          label="Bots"
          options={[
            { label: 'Hide bots', href: filterUrl({ hideBots: true }), current: params.hideBots },
            { label: 'Show bots', href: filterUrl({ hideBots: false }), current: !params.hideBots },
          ]}
        />
      </div>

      <dl className="admin-grid admin-totals">
        {[
          ['Page views', totals.pageviews],
          ['Raw page requests', totals.requests],
          ['Contact clicks', totals.contactClicks],
        ].map(([label, value]) => (
          <div className="admin-stat" key={label}>
            <dt>{label}</dt>
            <dd>{number.format(value as number)}</dd>
          </div>
        ))}
      </dl>
      <p className="admin-note">
        Page views are reported by the browser. Raw page requests are counted on the server and include visitors without
        JavaScript. One visit usually appears in both, so do not add them together.
      </p>

      <div className="admin-section admin-breakdowns">
        <BreakdownTable title="Countries" column="Country" data={breakdowns.countries} nameOf={countryName} empty="No page views in this period." />
        <BreakdownTable
          title="Referrers"
          column="Site"
          data={breakdowns.referrers}
          nameOf={(host) => host ?? ''}
          empty="No page views from other sites in this period."
        />
      </div>

      <section className="admin-section">
        <h2>Recent activity</h2>
        {activity.rows.length === 0 ? (
          <p className="admin-empty">
            {params.page > 1 ? <Link href={visitorsUrl({ ...params, page: 1 })}>Nothing on this page. Back to the newest activity.</Link> : 'No activity matches this view.'}
          </p>
        ) : (
          <Table label="Recent activity" columns={['When', 'Type', 'Path', 'IP address', 'Location', 'Device', 'Details']}>
            {activity.rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <Received iso={row.created_at} now={now} />
                </td>
                <td>
                  {TYPE_LABELS[row.event_name ?? (row.source as 'request' | 'pageview')]}
                  {row.is_bot && <span className="admin-sub">Bot</span>}
                </td>
                <td className="admin-raw">{row.path}</td>
                <td className="admin-raw">{row.ip ?? '—'}</td>
                <td className="admin-raw">{place(row.city, row.country)}</td>
                <td className="admin-raw">
                  {[row.browser, row.os].filter(Boolean).join(' · ') || 'Unknown'}
                  {row.device_type && <span className="admin-sub">{row.device_type}</span>}
                </td>
                <td className="admin-raw">{activityDetail(row) || '—'}</td>
              </tr>
            ))}
          </Table>
        )}
        <Pager label="Recent activity pages" page={params.page} hasMore={activity.hasMore} urlFor={(page) => visitorsUrl({ ...params, page })} />
      </section>

      <section className="admin-section">
        <h2>IP addresses · All retained data</h2>
        <p className="admin-note admin-note-lead">
          Covers every address still stored for this environment, not only the chosen period. Addresses are erased after 30 days.
          {params.hideBots && ' Addresses ever seen as a bot are hidden.'}
        </p>
        {ips.rows.length === 0 ? (
          <p className="admin-empty">
            {params.ipPage > 1 ? <Link href={visitorsUrl({ ...params, ipPage: 1 })}>Nothing on this page. Back to the newest addresses.</Link> : 'No addresses match this view.'}
          </p>
        ) : (
          <Table label="IP addresses, all retained data" columns={['IP address', 'Last seen', 'First seen', 'Page views', 'Raw requests', 'Sessions', 'Last location']}>
            {ips.rows.map((row) => (
              <tr key={row.ip}>
                <td className="admin-raw">
                  {row.ip}
                  {row.seen_as_bot && <span className="admin-sub">Seen as bot</span>}
                </td>
                <td>
                  <Received iso={row.last_seen} now={now} />
                </td>
                <td>
                  <Received iso={row.first_seen} now={now} />
                </td>
                <td>{number.format(row.pageviews)}</td>
                <td>{number.format(row.requests)}</td>
                <td>{number.format(row.sessions)}</td>
                <td className="admin-raw">{place(row.last_city, row.last_country)}</td>
              </tr>
            ))}
          </Table>
        )}
        <Pager label="IP address pages" page={params.ipPage} hasMore={ips.hasMore} urlFor={(ipPage) => visitorsUrl({ ...params, ipPage })} />
      </section>
    </AdminShell>
  )
}

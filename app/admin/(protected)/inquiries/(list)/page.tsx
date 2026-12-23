import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'
import { Received, StatusPill } from '@/components/admin/inquiry-parts'
import { FILTERS, PAGE_SIZE, listUrl, parseListParams } from '@/lib/inquiries'
import { listInquiries } from '@/lib/inquiries-server'

export const metadata: Metadata = { title: 'Inquiries' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function Inquiries({ searchParams }: Props) {
  const params = parseListParams(await searchParams)
  const result = await listInquiries(params)
  if (!result) redirect(listUrl({ ...params, page: 1 }))
  const { rows, total } = result
  const { filter, q, page } = params
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const now = new Date().getTime()
  const isFiltered = filter !== 'active' || q !== ''

  return (
    <AdminShell title="Inquiries">
      <AdminHeader eyebrow={`Inbox / ${total} ${total === 1 ? 'brief' : 'briefs'}`} title="Inquiries" />

      <nav className="admin-tabs" aria-label="Filter by status">
        {FILTERS.map(({ value, label }) => (
          <Link key={value} href={listUrl({ filter: value, q, page: 1 })} aria-current={value === filter ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </nav>

      <form className="admin-search" action="/admin/inquiries" role="search">
        {filter !== 'active' && <input type="hidden" name="status" value={filter} />}
        <label className="admin-field">
          <span className="admin-field-label">Search name, business, reference or email</span>
          {/* Keyed, so the box follows the URL on back/forward and when the search is cleared. */}
          <input key={q} type="search" name="q" defaultValue={q} maxLength={80} />
        </label>
        <button type="submit" className="admin-button">
          Search
        </button>
        {q && (
          <Link href={listUrl({ filter, q: '', page: 1 })} className="admin-button secondary">
            Clear
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <p className="admin-empty">
          {isFiltered ? 'No inquiries match this view.' : 'No inquiries yet. The contact form posts here.'}
        </p>
      ) : (
        <div className="admin-table-scroll" role="region" aria-label="Inquiries" tabIndex={0}>
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Received</th>
                <th scope="col">Name / business</th>
                <th scope="col">Services</th>
                <th scope="col">Reply by</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={row.seen_at ? undefined : 'is-unseen'}>
                  <td>
                    {/* Opening a brief marks it as seen, so it must not be prefetched. */}
                    <Link href={`/admin/inquiries/${row.id}`} prefetch={false}>
                      {row.reference}
                    </Link>
                    {!row.seen_at && <span className="visually-hidden"> (not opened yet)</span>}
                  </td>
                  <td>
                    <Received iso={row.created_at} now={now} />
                  </td>
                  <td>
                    {row.name}
                    {row.business && <span className="admin-sub">{row.business}</span>}
                  </td>
                  <td>
                    {row.services.slice(0, 2).join(', ')}
                    {row.services.length > 2 && ` +${row.services.length - 2}`}
                  </td>
                  <td>{row.reply_by}</td>
                  <td>
                    <StatusPill status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="admin-pager" aria-label="Pages">
          {page > 1 && <Link href={listUrl({ ...params, page: page - 1 })}>← Newer</Link>}
          <span>
            Page {page} / {pages}
          </span>
          {page < pages && <Link href={listUrl({ ...params, page: page + 1 })}>Older →</Link>}
        </nav>
      )}
    </AdminShell>
  )
}

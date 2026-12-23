import { STATUS_LABELS, formatDateTime, relativeTime, type QuoteStatus } from '@/lib/inquiries'

export function StatusPill({ status }: { status: QuoteStatus }) {
  return (
    <span className="admin-pill" data-status={status}>
      {STATUS_LABELS[status]}
    </span>
  )
}

export function Received({ iso, now }: { iso: string; now: number }) {
  return (
    <time dateTime={iso}>
      {relativeTime(iso, now)}
      <span className="admin-sub">{formatDateTime(iso)}</span>
    </time>
  )
}

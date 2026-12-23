import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'

export default function Loading() {
  return (
    <AdminShell title="Inquiries">
      <AdminHeader eyebrow="Inbox" title="Inquiries" />
      <p className="visually-hidden" role="status">
        Loading inquiries…
      </p>
      <div className="admin-skeleton" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
    </AdminShell>
  )
}

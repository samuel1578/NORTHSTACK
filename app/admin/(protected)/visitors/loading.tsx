import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'

export default function Loading() {
  return (
    <AdminShell title="Visitors">
      <AdminHeader eyebrow="Traffic" title="Visitors" />
      <p className="visually-hidden" role="status">
        Loading visitors…
      </p>
      <div className="admin-skeleton" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
    </AdminShell>
  )
}

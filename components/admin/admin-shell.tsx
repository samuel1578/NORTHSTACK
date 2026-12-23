import { Suspense, type ReactNode } from 'react'
import { AdminFrame } from '@/components/admin/admin-frame'
import { countNewInquiries } from '@/lib/inquiries-server'

async function NewInquiriesBadge() {
  const count = await countNewInquiries()
  if (!count) return null
  return (
    <span className="admin-badge">
      {count}
      <span className="visually-hidden"> new</span>
    </span>
  )
}

export function AdminShell({ children, title = 'Overview' }: { children: ReactNode; title?: string }) {
  return (
    <AdminFrame
      title={title}
      inquiryBadge={
        <Suspense fallback={null}>
          <NewInquiriesBadge />
        </Suspense>
      }
    >
      {children}
    </AdminFrame>
  )
}

export function AdminHeader({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <>
      <div className="admin-label">{eyebrow}</div>
      <div className="admin-header-row">
        <h1 className="admin-title">{title}</h1>
        {action}
      </div>
    </>
  )
}

export function Field({
  label,
  value = '',
  full = false,
  area = false,
  type = 'text',
}: {
  label: string
  value?: string
  full?: boolean
  area?: boolean
  type?: string
}) {
  return (
    <label className={full ? 'admin-field full' : 'admin-field'}>
      <span className="admin-field-label">{label}</span>
      {area ? <textarea defaultValue={value} /> : <input type={type} defaultValue={value} />}
    </label>
  )
}

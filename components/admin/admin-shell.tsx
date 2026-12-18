import Link from 'next/link'
import type { ReactNode } from 'react'
import { NorthStackMark } from '@/components/brand/northstack-mark'
import { adminNav } from '@/lib/data'

export function AdminShell({ children, title = 'Overview' }: { children: ReactNode; title?: string }) {
  return (
    <div className="admin-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="admin-side">
        <Link href="/" className="brand-mark">
          <NorthStackMark size={20} />
          <span>
            NorthStack
            <br />
            Admin
          </span>
        </Link>
        <nav aria-label="Admin">
          {adminNav.map(([label, href]) => (
            <Link
              href={href}
              key={href}
              className={title === label ? 'active' : ''}
              aria-current={title === label ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="admin-side-note">Preview mode / No backend connected</div>
      </aside>
      <main id="main" tabIndex={-1} className="admin-content">
        <div className="admin-top">
          <span className="admin-label">NorthStack Archive Administration</span>
          <Link href="/" className="admin-top-link">
            View public site ↗
          </Link>
        </div>
        {children}
      </main>
    </div>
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

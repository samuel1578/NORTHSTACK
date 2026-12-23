import Link from 'next/link'
import type { ReactNode } from 'react'
import { signOut } from '@/app/admin/login/actions'
import { NorthStackMark } from '@/components/brand/northstack-mark'
import { adminNav } from '@/lib/data'

/** The admin sidebar and page frame. No data of its own, so error boundaries can use it too. */
export function AdminFrame({ children, title, inquiryBadge }: { children: ReactNode; title: string; inquiryBadge?: ReactNode }) {
  const isPreview = adminNav.some(([label, , state]) => label === title && state === 'preview')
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
          {adminNav.map(([label, href, state]) => (
            <Link
              href={href}
              key={href}
              className={title === label ? 'active' : ''}
              aria-current={title === label ? 'page' : undefined}
            >
              {label}
              {state === 'preview' && <span className="admin-nav-tag">Preview</span>}
              {label === 'Inquiries' && inquiryBadge}
            </Link>
          ))}
        </nav>
        <div className="admin-side-foot">
          <form action={signOut}>
            <button type="submit" className="admin-button secondary">
              Sign out
            </button>
          </form>
          <div className="admin-side-note">Connected · Supabase</div>
        </div>
      </aside>
      <main id="main" tabIndex={-1} className="admin-content">
        <div className="admin-top">
          <span className="admin-label">
            NorthStack Archive Administration{isPreview && ' / Preview: not connected yet'}
          </span>
          <Link href="/" className="admin-top-link">
            View public site ↗
          </Link>
        </div>
        {children}
      </main>
    </div>
  )
}

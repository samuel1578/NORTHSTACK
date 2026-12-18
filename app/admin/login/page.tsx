import type { Metadata } from 'next'
import Link from 'next/link'
import { Field } from '@/components/admin/admin-shell'
import { NorthStackMark } from '@/components/brand/northstack-mark'

export const metadata: Metadata = { title: 'Sign in' }

export default function Login() {
  return (
    <div className="admin-shell admin-login">
      <div className="admin-login-panel">
        <Link href="/" className="brand-mark">
          <NorthStackMark size={20} />
          <span>
            NorthStack
            <br />
            Collective
          </span>
        </Link>
        <div className="admin-login-body">
          <div className="mono">NorthStack Archive Administration</div>
          <h1 className="admin-title admin-login-title">Sign in</h1>
          <div className="admin-editor-grid">
            <Field label="Email" type="email" full />
            <Field label="Password" type="password" full />
          </div>
          <button type="button" className="admin-button admin-login-submit">
            Sign in
          </button>
          <p className="admin-login-note">UI shell only. Authentication will be connected later.</p>
        </div>
      </div>
    </div>
  )
}

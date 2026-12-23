import type { Metadata } from 'next'
import Link from 'next/link'
import { LoginForm } from '@/components/admin/login-form'
import { NorthStackMark } from '@/components/brand/northstack-mark'
import { safeAdminPath } from '@/lib/admin-paths'

export const metadata: Metadata = { title: 'Sign in' }

type Props = { searchParams: Promise<{ next?: string | string[] }> }

export default async function Login({ searchParams }: Props) {
  const { next } = await searchParams
  return (
    <div className="admin-shell admin-login">
      <main className="admin-login-panel">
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
          <LoginForm next={safeAdminPath(next)} />
          <p className="admin-login-note">Studio accounts only. New accounts are added by the owner.</p>
        </div>
      </main>
    </div>
  )
}

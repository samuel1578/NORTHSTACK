'use client'

import { useActionState } from 'react'
import { signIn, type LoginState } from '@/app/admin/login/actions'

const initial: LoginState = { error: '', email: '' }

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, initial)
  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <div className="admin-editor-grid">
        <label className="admin-field full">
          <span className="admin-field-label">Email</span>
          <input type="email" name="email" autoComplete="username" required defaultValue={state.email} />
        </label>
        <label className="admin-field full">
          <span className="admin-field-label">Password</span>
          <input type="password" name="password" autoComplete="current-password" required />
        </label>
      </div>
      <button type="submit" className="admin-button admin-login-submit" disabled={pending} aria-busy={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="admin-login-note admin-error" aria-live="polite">
        {pending ? '' : state.error}
      </p>
    </form>
  )
}

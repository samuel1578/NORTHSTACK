'use server'

import { redirect } from 'next/navigation'
import { ADMIN_LOGIN, safeAdminPath } from '@/lib/admin-paths'
import { createClient } from '@/lib/supabase/server'

export type LoginState = { error: string; email: string }

const text = (form: FormData, key: string) => {
  const value = form.get(key)
  return typeof value === 'string' ? value : ''
}

export async function signIn(_previous: LoginState, form: FormData): Promise<LoginState> {
  const email = text(form, 'email').trim()
  const password = text(form, 'password')
  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    // One message for every cause, so the form does not reveal which accounts exist.
    console.warn('[admin] sign-in failed', { code: error.code ?? error.name })
    return { error: 'Email or password is incorrect.', email }
  }

  const { data: isAdmin, error: checkError } = await supabase.rpc('is_admin')
  if (isAdmin !== true) {
    await supabase.auth.signOut({ scope: 'local' })
    if (checkError) {
      console.error('[admin] is_admin check failed', { code: checkError.code })
      return { error: "We couldn't check your admin access. Try again.", email }
    }
    return { error: "This account doesn't have admin access.", email }
  }

  redirect(safeAdminPath(form.get('next')))
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut({ scope: 'local' })
  redirect(ADMIN_LOGIN)
}

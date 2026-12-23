import 'server-only'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { ADMIN_LOGIN } from '@/lib/admin-paths'
import { createClient } from '@/lib/supabase/server'

export type AdminSession = { supabase: SupabaseClient; user: User }

/** The signed-in admin, or null. getUser() checks the session with Supabase Auth; is_admin() checks the allow-list. */
export const getAdmin = cache(async (): Promise<AdminSession | null> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return null
  const { data: isAdmin, error } = await supabase.rpc('is_admin')
  if (error) console.error('[admin] is_admin check failed', { code: error.code })
  return isAdmin === true ? { supabase, user: data.user } : null
})

/** For pages and layouts: the signed-in admin, or a redirect to the login page. */
export async function requireAdmin(): Promise<AdminSession> {
  return (await getAdmin()) ?? redirect(ADMIN_LOGIN)
}

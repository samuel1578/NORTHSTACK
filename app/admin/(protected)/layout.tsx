import type { ReactNode } from 'react'
import { requireAdmin } from '@/lib/supabase/require-admin'

export const dynamic = 'force-dynamic'

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  await requireAdmin()
  return children
}

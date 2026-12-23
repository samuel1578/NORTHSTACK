'use server'

import { revalidatePath } from 'next/cache'
import { NOTES_MAX, isStatus, isUuid } from '@/lib/inquiries'
import { getAdmin } from '@/lib/supabase/require-admin'

export type ActionResult = { ok: boolean; message: string }

const fail = (message: string): ActionResult => ({ ok: false, message })

/* Server actions are public endpoints and their arguments come from the browser, so each call checks both. */

async function updateInquiry(id: unknown, change: { status: string } | { admin_notes: string }, done: string): Promise<ActionResult> {
  const admin = await getAdmin()
  if (!admin) return fail('Your session has ended. Sign in again.')
  if (typeof id !== 'string' || !isUuid(id)) return fail('This inquiry does not exist.')

  const { data, error } = await admin.supabase.from('quote_requests').update(change).eq('id', id).select('id')
  if (error) {
    console.error('[inquiries] update failed', { code: error.code })
    return fail('Not saved. Try again.')
  }
  if (data.length === 0) return fail('This inquiry does not exist.')

  // Every admin page shows the count of new inquiries.
  revalidatePath('/admin', 'layout')
  return { ok: true, message: done }
}

export async function updateStatus(id: string, status: string): Promise<ActionResult> {
  if (!isStatus(status)) return fail('Unknown status.')
  return updateInquiry(id, { status }, 'Status saved.')
}

export async function saveNotes(id: string, notes: string): Promise<ActionResult> {
  if (typeof notes !== 'string') return fail('Not saved. Try again.')
  const clean = notes.replace(/\r\n?/g, '\n').replaceAll('\u0000', '')
  if (clean.length > NOTES_MAX) return fail(`Keep notes under ${NOTES_MAX} characters.`)
  return updateInquiry(id, { admin_notes: clean }, 'Notes saved.')
}

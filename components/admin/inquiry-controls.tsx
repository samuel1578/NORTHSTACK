'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { saveNotes, updateStatus, type ActionResult } from '@/app/admin/(protected)/inquiries/[id]/actions'
import { NOTES_MAX, STATUSES, STATUS_LABELS, type QuoteStatus } from '@/lib/inquiries'

export function InquiryControls({ id, status, notes }: { id: string; status: QuoteStatus; notes: string }) {
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<ActionResult | null>(null)

  function run(action: () => Promise<ActionResult>) {
    setResult(null)
    startTransition(async () => {
      const next = await action().catch((): ActionResult => ({ ok: false, message: 'Not saved. Check your connection and try again.' }))
      setResult(next)
    })
  }

  function onStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get('status'))
    run(() => updateStatus(id, value))
  }

  function onNotes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Read from the field: FormData would turn each line break into two characters.
    const { value } = event.currentTarget.elements.namedItem('notes') as HTMLTextAreaElement
    run(() => saveNotes(id, value))
  }

  return (
    <div className="admin-section" aria-busy={pending}>
      <h2>Status and notes</h2>
      <form className="admin-search" onSubmit={onStatus}>
        <label className="admin-field">
          <span className="admin-field-label">Status</span>
          {/* Keyed, so the box follows the saved status after "Mark spam" or "Archive". */}
          <select key={status} name="status" defaultValue={status}>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="admin-button" disabled={pending}>
          Save status
        </button>
        <button
          type="button"
          className="admin-button secondary"
          disabled={pending || status === 'spam'}
          onClick={() => run(() => updateStatus(id, 'spam'))}
        >
          Mark spam
        </button>
        <button
          type="button"
          className="admin-button secondary"
          disabled={pending || status === 'archived'}
          onClick={() => run(() => updateStatus(id, 'archived'))}
        >
          Archive
        </button>
      </form>

      <form onSubmit={onNotes}>
        <label className="admin-field">
          <span className="admin-field-label">Private notes</span>
          <textarea name="notes" defaultValue={notes} maxLength={NOTES_MAX} rows={6} />
        </label>
        <button type="submit" className="admin-button admin-notes-save" disabled={pending}>
          Save notes
        </button>
      </form>

      <p className={result && !result.ok ? 'admin-note admin-error' : 'admin-note'} aria-live="polite">
        {pending ? 'Saving…' : result?.message}
      </p>
    </div>
  )
}

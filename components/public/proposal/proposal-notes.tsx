'use client'

import { useEffect, useRef, useState } from 'react'
import { NotebookPen, X } from 'lucide-react'
import { copyText, store } from '@/lib/proposal-client'

const TOPICS = [
  { key: 'general', label: 'General' },
  { key: 'projectA', label: 'Project A' },
  { key: 'projectB', label: 'Project B' },
  { key: 'next', label: 'Decisions and next steps' },
] as const
type Notes = Record<(typeof TOPICS)[number]['key'], string>
const EMPTY: Notes = { general: '', projectA: '', projectB: '', next: '' }

function restore(saved: string | null): Notes {
  try {
    const value = JSON.parse(saved ?? '{}')
    const read = (key: keyof Notes) => (typeof value?.[key] === 'string' ? value[key] : '')
    return { general: read('general'), projectA: read('projectA'), projectB: read('projectB'), next: read('next') }
  } catch {
    return EMPTY
  }
}

/** Meeting notes beside the page. They stay in this browser: nothing is sent to the server. */
export function ProposalNotes({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false)
  const [notes, setNotes] = useState<Notes>(EMPTY)
  const [message, setMessage] = useState('Saved only on this device')
  const trigger = useRef<HTMLButtonElement>(null)
  const firstField = useRef<HTMLTextAreaElement>(null)
  const key = `northstack-proposal:${slug}:notes`

  useEffect(() => setNotes(restore(store.read(key))), [key])
  useEffect(() => {
    if (open) firstField.current?.focus()
  }, [open])

  function save(next: Notes) {
    setNotes(next)
    setMessage(store.write(key, JSON.stringify(next)) ? 'Saved only on this device' : 'Not saved: copy your notes before you leave')
  }

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  const isEmpty = TOPICS.every((topic) => !notes[topic.key].trim())
  const asText = () =>
    [
      `Meeting notes, ${new Date().toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })}`,
      ...TOPICS.filter((topic) => notes[topic.key].trim()).map((topic) => `${topic.label}\n${notes[topic.key].trim()}`),
    ].join('\n\n')

  function download() {
    const url = URL.createObjectURL(new Blob([asText()], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `meeting-notes-${slug}.txt`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('Downloaded')
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="contact-btn is-solid proposal-notes-trigger"
        aria-expanded={open}
        aria-controls="meeting-notes"
        onClick={() => setOpen(true)}
        hidden={open}
      >
        <NotebookPen size={16} aria-hidden="true" /> Notes
      </button>
      <aside
        id="meeting-notes"
        className="proposal-notes"
        aria-label="Meeting notes"
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close()
        }}
      >
        <div className="proposal-notes-head">
          <h2>Meeting notes</h2>
          <button type="button" className="proposal-icon" aria-label="Close notes" onClick={close}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="proposal-notes-body">
          {TOPICS.map((topic, index) => (
            <label className="brief-field" key={topic.key}>
              <span className="brief-label mono">{topic.label}</span>
              <textarea
                ref={index === 0 ? firstField : undefined}
                className="brief-input"
                value={notes[topic.key]}
                onChange={(event) => save({ ...notes, [topic.key]: event.target.value })}
              />
            </label>
          ))}
        </div>
        <div className="proposal-notes-foot">
          <span className="proposal-hint" role="status">
            {message}
          </span>
          <button
            type="button"
            className="contact-btn"
            disabled={isEmpty}
            onClick={async () => setMessage((await copyText(asText())) ? 'Copied' : 'Copy blocked: use Download')}
          >
            Copy
          </button>
          <button type="button" className="contact-btn" disabled={isEmpty} onClick={download}>
            Download
          </button>
          <button
            type="button"
            className="contact-btn"
            disabled={isEmpty}
            onClick={() => {
              if (window.confirm('Delete these notes from this device?')) save(EMPTY)
            }}
          >
            Clear
          </button>
        </div>
      </aside>
    </>
  )
}

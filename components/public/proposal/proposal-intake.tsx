'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { copyText, store, submitAnswers, uploadFiles } from '@/lib/proposal-client'
import {
  FORMS,
  emptyAnswers,
  fieldsOf,
  fileProblem,
  formatAnswers,
  parseAnswers,
  restoreDraft,
  type AnswerValue,
  type Answers,
  type FormErrors,
  type ProjectType,
} from '@/lib/proposal-forms'
import { whatsappUrl } from '@/lib/site'
import { ProposalField } from './proposal-field'

type Failure = 'rate_limited' | 'network' | 'server'
type Sent = { reference: string; files: 'none' | 'uploading' | 'done'; missing: string[] }

const FAILURES: Record<Failure, string> = {
  network: "We couldn't reach the server. Check your connection and try again. Your answers are still here.",
  server: 'Something went wrong on our side and your answers were not sent. Try again, or copy them and send them on WhatsApp.',
  rate_limited: 'Too many forms were sent from this connection. Try again in an hour, or copy your answers and send them on WhatsApp.',
}

function IntakeForm({ slug, type }: { slug: string; type: ProjectType }) {
  const [answers, setAnswers] = useState<Answers>(() => emptyAnswers(type))
  const [files, setFiles] = useState<Record<string, File>>({})
  const [errors, setErrors] = useState<FormErrors>({})
  const [draft, setDraft] = useState<'empty' | 'saved' | 'blocked'>('empty')
  const [lastReference, setLastReference] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [sent, setSent] = useState<Sent | null>(null)
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const honeypot = useRef<HTMLInputElement>(null)
  const doneHeading = useRef<HTMLHeadingElement>(null)
  /** Focus to move once the next render is on screen. */
  const pendingFocus = useRef<(() => void) | null>(null)

  const draftKey = `northstack-proposal:${slug}:${type}`
  const sentKey = `${draftKey}:sent`
  const idOf = (key: string) => `${type}-${key}`

  useEffect(() => {
    const focus = pendingFocus.current
    pendingFocus.current = null
    focus?.()
  })

  // The server renders an empty form; a draft on this device is filled in after hydration.
  useEffect(() => {
    setLastReference(store.read(sentKey))
    const saved = store.read(draftKey)
    if (!saved) return
    try {
      setAnswers(restoreDraft(type, JSON.parse(saved)))
      setDraft('saved')
    } catch {
      // A damaged draft: start with an empty form.
    }
  }, [draftKey, sentKey, type])

  function clearError(key: string) {
    if (!errors[key]) return
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  function update(key: string, value: AnswerValue) {
    const next = { ...answers, [key]: value }
    setAnswers(next)
    setDraft(store.write(draftKey, JSON.stringify(next)) ? 'saved' : 'blocked')
    clearError(key)
  }

  function chooseFile(key: string, file: File | null) {
    const problem = file && fileProblem(type, { field: key, name: file.name, size: file.size })
    if (problem) {
      setErrors((current) => ({ ...current, [key]: problem }))
      return
    }
    clearError(key)
    setFiles(({ [key]: _, ...rest }) => (file ? { ...rest, [key]: file } : rest))
  }

  function showErrors(found: FormErrors) {
    setErrors(found)
    const first = fieldsOf(type).find((field) => found[field.key])
    if (first) pendingFocus.current = () => document.getElementById(idOf(first.key))?.focus()
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    setFailure(null)
    const checked = parseAnswers(type, answers)
    if (!checked.ok) {
      showErrors(checked.errors)
      return
    }
    setErrors({})
    setSending(true)
    const result = await submitAnswers({ slug, type, answers, files, honeypot: honeypot.current?.value ?? '' })
    setSending(false)
    if (!result.ok) {
      if (result.reason === 'invalid') showErrors(result.errors)
      else setFailure(result.reason)
      return
    }

    store.write(draftKey, null)
    store.write(sentKey, result.reference)
    setLastReference(result.reference)
    setDraft('empty')
    const hasFiles = Object.keys(files).length > 0
    setSent({ reference: result.reference, files: hasFiles ? 'uploading' : 'none', missing: [] })
    pendingFocus.current = () => doneHeading.current?.focus()
    if (hasFiles) {
      const missing = await uploadFiles(result.submissionId, result.uploads, files)
      setSent({ reference: result.reference, files: 'done', missing })
    }
  }

  async function onCopy() {
    setCopied((await copyText(formatAnswers(type, answers))) ? 'copied' : 'failed')
    window.setTimeout(() => setCopied('idle'), 2500)
  }

  if (sent) {
    const chat = whatsappUrl(`Hi Northstack, I sent my answers. Reference: ${sent.reference}.`)
    return (
      <div className="brief-done">
        <span className="mono accent-text">Answers received · {sent.reference}</span>
        <h3 ref={doneHeading} tabIndex={-1}>
          Thank you.
        </h3>
        <p>Keep this reference: {sent.reference}. We will review your answers and reply within 24 to 48 hours.</p>
        <div role="status">
          {sent.files === 'uploading' && <p className="proposal-status">Uploading your files. Keep this page open…</p>}
          {sent.files === 'done' && sent.missing.length === 0 && <p className="proposal-status">Your files arrived safely.</p>}
          {sent.missing.length > 0 && (
            <div className="brief-summary-box">
              <p>Your answers are saved, but these files did not arrive:</p>
              <ul>
                {sent.missing.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              Send them to us on WhatsApp with your reference.
            </div>
          )}
        </div>
        <div className="brief-done-actions">
          {chat && (
            <a className="contact-btn is-solid" href={chat} target="_blank" rel="noopener noreferrer">
              Continue on WhatsApp ↗
            </a>
          )}
          <button type="button" className="contact-btn" disabled={sent.files === 'uploading'} onClick={() => setSent(null)}>
            Change my answers
          </button>
        </div>
      </div>
    )
  }

  const flagged = fieldsOf(type).filter((field) => errors[field.key])
  const chat = whatsappUrl()

  return (
    <form className="brief-form" noValidate onSubmit={onSubmit} aria-label={`${FORMS[type].short}: ${FORMS[type].title}`}>
      <div className="proposal-form-status mono">
        <span>{lastReference ? `Last sent: ${lastReference}` : 'Nothing sent yet'}</span>
        <span>
          {draft === 'saved' ? 'Draft saved on this device' : draft === 'blocked' ? 'This browser cannot save drafts' : '* Required'}
        </span>
      </div>

      {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Company site
          <input type="text" name="company_site" tabIndex={-1} autoComplete="off" ref={honeypot} />
        </label>
      </div>

      {FORMS[type].questions.map((question) => (
        <fieldset className="brief-group" key={question.number}>
          <legend>
            <span className="brief-num mono">{question.number}</span>
            {question.title}
          </legend>
          <div className="brief-fields">
            {question.fields
              .filter((field) => field.key !== 'paymentOther' || answers.payment === 'Other')
              .map((field) => (
                <ProposalField
                  key={field.key}
                  field={field}
                  id={idOf(field.key)}
                  value={answers[field.key]}
                  file={files[field.key]}
                  error={errors[field.key]}
                  onChange={(value) => update(field.key, value)}
                  onFile={(file) => chooseFile(field.key, file)}
                />
              ))}
          </div>
        </fieldset>
      ))}

      <div role="alert">
        {flagged.length > 0 && (
          <div className="brief-summary-box">
            <p>{flagged.length === 1 ? 'One thing to fix before sending:' : `${flagged.length} things to fix before sending:`}</p>
            <ul>
              {flagged.map((field) => (
                <li key={field.key}>{errors[field.key]}</li>
              ))}
            </ul>
          </div>
        )}
        {failure && (
          <div className="brief-summary-box">
            <p>{FAILURES[failure]}</p>
            <div className="brief-done-actions">
              <button type="button" className="contact-btn" onClick={onCopy}>
                {copied === 'copied' ? 'Copied' : copied === 'failed' ? 'Copy blocked by browser' : 'Copy my answers'}
              </button>
              {chat && (
                <a className="contact-btn" href={chat} target="_blank" rel="noopener noreferrer">
                  Open WhatsApp ↗
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="proposal-submit">
        <button type="submit" className="contact-btn is-solid" disabled={sending} aria-busy={sending}>
          {sending ? 'Sending…' : failure ? 'Try again →' : `Send ${FORMS[type].short} answers →`}
        </button>
        <p className="proposal-hint">
          Used only to prepare your quote. See our <Link href="/privacy">privacy page</Link>. Drafts stay on this device, but files
          must be chosen again if you reload.
        </p>
      </div>
    </form>
  )
}

/** The two forms as tabs. Both stay mounted, so switching never loses anything. Links with data-intake open their tab. */
export function ProposalIntake({ slug, types }: { slug: string; types: ProjectType[] }) {
  const [active, setActive] = useState(types[0])
  const tabs = useRef<Partial<Record<ProjectType, HTMLButtonElement | null>>>({})

  useEffect(() => {
    const onLink = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-intake]') : null
      const type = types.find((item) => item === link?.dataset.intake)
      if (type) setActive(type)
    }
    document.addEventListener('click', onLink)
    return () => document.removeEventListener('click', onLink)
  }, [types])

  function onKeyDown(event: KeyboardEvent) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = types[(types.indexOf(active) + step + types.length) % types.length]
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <div className="proposal-intake">
      <div className="proposal-tabs" role="tablist" aria-label="Choose a project" onKeyDown={onKeyDown}>
        {types.map((type) => (
          <button
            key={type}
            ref={(element) => {
              tabs.current[type] = element
            }}
            type="button"
            role="tab"
            id={`tab-${type}`}
            aria-controls={`panel-${type}`}
            aria-selected={type === active}
            tabIndex={type === active ? 0 : -1}
            onClick={() => setActive(type)}
          >
            <span className="mono">{FORMS[type].short}</span>
            {FORMS[type].title}
          </button>
        ))}
      </div>
      {types.map((type) => (
        <div key={type} role="tabpanel" id={`panel-${type}`} aria-labelledby={`tab-${type}`} hidden={type !== active}>
          <IntakeForm slug={slug} type={type} />
        </div>
      ))}
    </div>
  )
}

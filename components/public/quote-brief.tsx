'use client'

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  ABOUT_MAX,
  FEATURES,
  REFERENCES_MAX,
  REPLY_BY,
  SERVICES,
  TIMELINES,
  cleanBrief,
  emptyBrief,
  formatBrief,
  submitBrief,
  validateBrief,
  type BriefErrors,
  type QuoteBrief,
} from '@/lib/quote'
import { site, whatsappUrl } from '@/lib/site'

type Field = keyof QuoteBrief
type Step = 1 | 2 | 3 | 4

/** Mobile steps (≤800px). On desktop every step shows at once. */
const STEP_FIELDS: Record<Step, Field[]> = {
  1: ['services', 'features'],
  2: ['budget', 'timeline'],
  3: ['about', 'references'],
  4: ['name', 'business', 'whatsapp', 'email', 'replyBy'],
}
const STEP_TITLES: Record<Step, string> = {
  1: 'What you need',
  2: 'Budget and timeline',
  3: 'About the project',
  4: 'Your details',
}
const FIELD_ORDER = Object.values(STEP_FIELDS).flat()
const stepOf = (field: Field) => (Number(Object.keys(STEP_FIELDS).find((s) => STEP_FIELDS[Number(s) as Step].includes(field))) || 1) as Step

/** Mailto bodies get long fast; keep the whole URL inside what mail clients accept. */
const MAIL_BODY_MAX = 1800

/** After sending: saved on the server, or handed to the visitor to send because saving failed. */
type Outcome = { brief: QuoteBrief; saved: false } | { brief: QuoteBrief; saved: true; reference: string | null }

function mailtoUrl(brief: QuoteBrief): string | null {
  if (!site.contact.email) return null
  const text = formatBrief(brief)
  const body = text.length > MAIL_BODY_MAX ? `${text.slice(0, MAIL_BODY_MAX - 1)}…` : text
  const subject = `Quote request — ${brief.name || 'new project'}`
  return `mailto:${site.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

function Chip({
  pressed,
  onClick,
  children,
  chipRef,
}: {
  pressed: boolean
  onClick: () => void
  children: ReactNode
  chipRef?: (element: HTMLButtonElement | null) => void
}) {
  return (
    <button type="button" className="chip" aria-pressed={pressed} onClick={onClick} ref={chipRef}>
      {children}
    </button>
  )
}

export function QuoteBriefForm() {
  const uid = useId()
  const id = (name: string) => `${uid}-${name}`

  const [brief, setBrief] = useState<QuoteBrief>(emptyBrief)
  const [errors, setErrors] = useState<BriefErrors>({})
  const [step, setStep] = useState<Step>(1)
  const [announcement, setAnnouncement] = useState('')
  const [sending, setSending] = useState(false)
  const [rateLimited, setRateLimited] = useState(false)
  const [sent, setSent] = useState<Outcome | null>(null)
  const [copied, setCopied] = useState(false)

  const fields = useRef<Partial<Record<Field, HTMLElement | null>>>({})
  const legends = useRef<Partial<Record<Step, HTMLLegendElement | null>>>({})
  const stepNav = useRef<HTMLDivElement>(null)
  const doneHeading = useRef<HTMLHeadingElement>(null)
  const honeypot = useRef<HTMLInputElement>(null)
  /** From performance.now(), which only counts up, so a wrong or changed device clock does not matter. */
  const mountedAt = useRef(0)
  /** Focus to move once the next render is on screen (a hidden step must be shown before it can take focus). */
  const pendingFocus = useRef<(() => void) | null>(null)

  useEffect(() => {
    const focus = pendingFocus.current
    pendingFocus.current = null
    focus?.()
  })

  useEffect(() => {
    mountedAt.current = performance.now()
  }, [])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  /** True when the mobile step flow is active: its nav is only displayed at ≤800px. */
  const stepped = () => !!stepNav.current && getComputedStyle(stepNav.current).display !== 'none'

  function update<K extends Field>(key: K, value: QuoteBrief[K]) {
    setBrief((current) => ({ ...current, [key]: value }))
    // Validation runs on submit; editing a flagged field just clears its message.
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current }
        delete next[key]
        return next
      })
    }
  }

  function toggle(key: 'services' | 'features', option: string) {
    const list = brief[key]
    update(key, list.includes(option) ? list.filter((item) => item !== option) : [...list, option])
  }

  function goTo(next: Step) {
    setStep(next)
    setAnnouncement(`Step ${next} of 4: ${STEP_TITLES[next]}`)
    pendingFocus.current = () => legends.current[next]?.focus()
  }

  /** Shows the errors, moves to the first one (switching step on mobile). Returns true when there were none. */
  function report(found: BriefErrors): boolean {
    setErrors(found)
    const first = FIELD_ORDER.find((field) => found[field])
    if (!first) return true
    if (stepped() && stepOf(first) !== step) setStep(stepOf(first))
    pendingFocus.current = () => fields.current[first]?.focus()
    return false
  }

  function onContinue() {
    const all = validateBrief(brief)
    const current = Object.fromEntries(STEP_FIELDS[step].filter((field) => all[field]).map((field) => [field, all[field]])) as BriefErrors
    if (report(current) && step < 4) goTo((step + 1) as Step)
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    // Enter in a field on an early mobile step means "Continue", not "send".
    if (stepped() && step < 4) {
      onContinue()
      return
    }
    if (!report(validateBrief(brief))) return
    setSending(true)
    setRateLimited(false)
    const clean = cleanBrief(brief)
    const result = await submitBrief({
      ...clean,
      company_site: honeypot.current?.value ?? '',
      elapsedMs: Math.round(performance.now() - mountedAt.current),
    })
    setSending(false)
    if (!result.ok && result.reason === 'invalid') {
      report(result.errors ?? {})
      return
    }
    if (!result.ok && result.reason === 'rate_limited') {
      setRateLimited(true)
      return
    }
    // Network or server trouble falls back to the visitor sending it themselves, so no brief is lost.
    setSent(result.ok ? { brief: clean, saved: true, reference: result.reference } : { brief: clean, saved: false })
    pendingFocus.current = () => doneHeading.current?.focus()
  }

  function onRestart() {
    setBrief(emptyBrief)
    setErrors({})
    setStep(1)
    setSent(null)
    mountedAt.current = performance.now()
    pendingFocus.current = () => legends.current[1]?.focus()
  }

  function onEdit() {
    setSent(null)
    pendingFocus.current = () => legends.current[stepped() ? step : 1]?.focus()
  }

  function onCopy(text: string) {
    navigator.clipboard
      ?.writeText(text)
      .then(() => setCopied(true))
      .catch(() => {
        // Clipboard blocked: the WhatsApp and email routes still work.
      })
  }

  const errorProps = (field: Field) =>
    errors[field] ? { 'aria-invalid': true as const, 'aria-describedby': id(`${field}-error`) } : {}

  const errorText = (field: Field) =>
    errors[field] ? (
      <p className="brief-error" id={id(`${field}-error`)}>
        {errors[field]}
      </p>
    ) : null

  const legend = (s: Step, num: string, text: string, first: boolean) => (
    <legend
      tabIndex={-1}
      ref={
        first
          ? (element) => {
              legends.current[s] = element
            }
          : undefined
      }
    >
      <span className="brief-num mono">{num}</span>
      {text}
    </legend>
  )

  const stepProps = (s: Step) => ({ className: 'brief-step', 'data-step': s, 'data-current': s === step })

  if (sent?.saved) {
    const wa = whatsappUrl(formatBrief(sent.brief, sent.reference ?? ''))
    return (
      <div className="brief-done" role="status">
        <span className="mono accent-text">Brief received{sent.reference && ` · ${sent.reference}`}</span>
        <h3 ref={doneHeading} tabIndex={-1}>
          We&apos;ve got it.
        </h3>
        <p>A confirmation is on its way if you left an email. Samuel will reply within one working day.</p>
        <div className="brief-done-actions">
          {wa && (
            <a className="contact-btn is-solid" href={wa} target="_blank" rel="noopener noreferrer">
              Continue on WhatsApp ↗
            </a>
          )}
          <button type="button" className="contact-btn" onClick={onRestart}>
            Send another brief
          </button>
        </div>
        <p className="mono brief-fine">No spam. Used only to reply to you.</p>
      </div>
    )
  }

  if (sent) {
    const wa = whatsappUrl(formatBrief(sent.brief))
    const mail = mailtoUrl(sent.brief)
    return (
      <div className="brief-done" role="status">
        <span className="mono accent-text">Brief ready</span>
        <h3 ref={doneHeading} tabIndex={-1}>
          One last step.
        </h3>
        <p>Send it to us on WhatsApp or by email and Samuel will reply within one working day.</p>
        <div className="brief-done-actions">
          {wa && (
            <a className="contact-btn is-solid" href={wa} target="_blank" rel="noopener noreferrer">
              Send on WhatsApp ↗
            </a>
          )}
          {mail && (
            <a className="contact-btn" href={mail}>
              Send by email
            </a>
          )}
          <button type="button" className="contact-btn" onClick={() => onCopy(formatBrief(sent.brief))}>
            <span aria-live="polite">{copied ? 'Copied' : 'Copy brief'}</span>
          </button>
          <button type="button" className="contact-btn" onClick={onEdit}>
            Edit brief
          </button>
        </div>
        <p className="mono brief-fine">No spam. Used only to reply to you.</p>
      </div>
    )
  }

  const errorCount = Object.keys(errors).length
  const waInstead = whatsappUrl(formatBrief(brief))

  return (
    <form className="brief-form" noValidate onSubmit={onSubmit} aria-label="Project brief">
      <div className="brief-stepper">
        <span className="mono">
          Step {step} / 4 <span className="muted-text">· {STEP_TITLES[step]}</span>
        </span>
        <div className="brief-progress" aria-hidden="true">
          {([1, 2, 3, 4] as const).map((s) => (
            <span key={s} data-on={s <= step} />
          ))}
        </div>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>

      {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Company site
          <input type="text" name="company_site" tabIndex={-1} autoComplete="off" ref={honeypot} />
        </label>
      </div>

      <div {...stepProps(1)}>
        <fieldset className="brief-group" {...errorProps('services')}>
          {legend(1, '01', 'What do you need?', true)}
          <div className="chip-row">
            {SERVICES.map((option, index) => (
              <Chip
                key={option}
                pressed={brief.services.includes(option)}
                onClick={() => toggle('services', option)}
                chipRef={
                  index === 0
                    ? (element) => {
                        fields.current.services = element
                      }
                    : undefined
                }
              >
                {option}
              </Chip>
            ))}
          </div>
          {errorText('services')}
        </fieldset>

        <fieldset className="brief-group">
          {legend(1, '02', 'Features it must have', false)}
          <div className="chip-row">
            {FEATURES.map((option) => (
              <Chip key={option} pressed={brief.features.includes(option)} onClick={() => toggle('features', option)}>
                {option}
              </Chip>
            ))}
          </div>
        </fieldset>
      </div>

      <div {...stepProps(2)}>
        <fieldset className="brief-group">
          {legend(2, '03', 'Budget in mind (optional)', true)}
          <input
            className="brief-input"
            type="text"
            name="budget"
            aria-label="Budget in mind (optional)"
            placeholder="A figure or range in GHS, or leave blank"
            maxLength={120}
            value={brief.budget}
            onChange={(event) => update('budget', event.target.value)}
          />
        </fieldset>

        <fieldset className="brief-group">
          {legend(2, '04', 'Timeline', false)}
          <div className="chip-row">
            {TIMELINES.map((option) => (
              <Chip
                key={option}
                pressed={brief.timeline === option}
                onClick={() => update('timeline', brief.timeline === option ? '' : option)}
              >
                {option}
              </Chip>
            ))}
          </div>
        </fieldset>
      </div>

      <div {...stepProps(3)}>
        <fieldset className="brief-group">
          {legend(3, '05', 'Tell us about the project', true)}
          <div className="brief-fields">
            <label className="brief-field full">
              <span className="brief-label mono">What should it do, and for whom?</span>
              <textarea
                className="brief-input"
                name="about"
                rows={6}
                ref={(element) => {
                  fields.current.about = element
                }}
                value={brief.about}
                onChange={(event) => update('about', event.target.value)}
                {...errorProps('about')}
              />
              <span className="brief-counter mono" aria-hidden="true">
                {brief.about.trim().length} / {ABOUT_MAX}
              </span>
              {errorText('about')}
            </label>
            <label className="brief-field full">
              <span className="brief-label mono">Reference links (optional)</span>
              <input
                className="brief-input"
                type="text"
                name="references"
                inputMode="url"
                placeholder="Sites you like, or your current site"
                ref={(element) => {
                  fields.current.references = element
                }}
                value={brief.references}
                onChange={(event) => update('references', event.target.value)}
                {...errorProps('references')}
              />
              {errorText('references')}
            </label>
          </div>
        </fieldset>
      </div>

      <div {...stepProps(4)}>
        <fieldset className="brief-group">
          {legend(4, '06', 'Your details', true)}
          <div className="brief-fields">
            <label className="brief-field">
              <span className="brief-label mono">Name *</span>
              <input
                className="brief-input"
                type="text"
                name="name"
                autoComplete="name"
                maxLength={120}
                required
                ref={(element) => {
                  fields.current.name = element
                }}
                value={brief.name}
                onChange={(event) => update('name', event.target.value)}
                {...errorProps('name')}
              />
              {errorText('name')}
            </label>
            <label className="brief-field">
              <span className="brief-label mono">Business / organisation</span>
              <input
                className="brief-input"
                type="text"
                name="business"
                autoComplete="organization"
                maxLength={160}
                value={brief.business}
                onChange={(event) => update('business', event.target.value)}
              />
            </label>
            <label className="brief-field">
              <span className="brief-label mono">WhatsApp number *</span>
              <input
                className="brief-input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                name="whatsapp"
                required
                ref={(element) => {
                  fields.current.whatsapp = element
                }}
                value={brief.whatsapp}
                onChange={(event) => update('whatsapp', event.target.value)}
                {...errorProps('whatsapp')}
              />
              {errorText('whatsapp')}
            </label>
            <label className="brief-field">
              <span className="brief-label mono">Email</span>
              <input
                className="brief-input"
                type="email"
                autoComplete="email"
                name="email"
                ref={(element) => {
                  fields.current.email = element
                }}
                value={brief.email}
                onChange={(event) => update('email', event.target.value)}
                {...errorProps('email')}
              />
              {errorText('email')}
            </label>
          </div>
          <div className="brief-subgroup" role="group" aria-labelledby={id('reply-label')}>
            <span className="brief-label mono" id={id('reply-label')}>
              Best way to reach you
            </span>
            <div className="chip-row">
              {REPLY_BY.map((option) => (
                <Chip key={option} pressed={brief.replyBy === option} onClick={() => update('replyBy', option)}>
                  {option}
                </Chip>
              ))}
            </div>
          </div>
        </fieldset>
      </div>

      <div role="alert" className="brief-summary">
        {errorCount > 0 && (
          <div className="brief-summary-box">
            <p>
              {errorCount === 1 ? 'One thing to fix before sending:' : `${errorCount} things to fix before sending:`}
            </p>
            <ul>
              {FIELD_ORDER.filter((field) => errors[field]).map((field) => (
                <li key={field}>{errors[field]}</li>
              ))}
            </ul>
          </div>
        )}
        {rateLimited && (
          <div className="brief-summary-box">
            <p>Too many briefs from this connection. Message us on WhatsApp instead.</p>
            {waInstead && (
              <a className="contact-btn" href={waInstead} target="_blank" rel="noopener noreferrer">
                Send on WhatsApp ↗
              </a>
            )}
          </div>
        )}
      </div>

      {/* Desktop: everything is on screen, one send button. */}
      <div className="brief-actions">
        <button type="submit" className="contact-btn is-solid" disabled={sending} aria-busy={sending}>
          {sending ? 'Sending…' : 'Send brief →'}
        </button>
        {waInstead && (
          <a className="brief-alt" href={waInstead} target="_blank" rel="noopener noreferrer">
            Send on WhatsApp instead ↗
          </a>
        )}
      </div>

      {/* Mobile: Back / Continue, with send on the last step. */}
      <div className="brief-stepnav" ref={stepNav}>
        {step > 1 && (
          <button type="button" className="contact-btn" onClick={() => goTo((step - 1) as Step)}>
            ← Back
          </button>
        )}
        {step < 4 ? (
          <button type="button" className="contact-btn is-solid" onClick={onContinue}>
            Continue →
          </button>
        ) : (
          <button type="submit" className="contact-btn is-solid" disabled={sending} aria-busy={sending}>
            {sending ? 'Sending…' : 'Send brief →'}
          </button>
        )}
      </div>

      <p className="mono brief-fine">No spam. Used only to reply to you.</p>
    </form>
  )
}

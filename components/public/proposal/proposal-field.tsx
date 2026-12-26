'use client'

import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, X } from 'lucide-react'
import type { AnswerValue, Field, Plan } from '@/lib/proposal-forms'

type Props = {
  field: Field
  /** Unique on the page. The first control in the field uses it, so errors can move focus there. */
  id: string
  value: AnswerValue | undefined
  file?: File
  error?: string
  onChange: (value: AnswerValue) => void
  onFile: (file: File | null) => void
}

function move<T>(rows: T[], from: number, to: number): T[] {
  const next = [...rows]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

function PlansInput({ id, rows, onChange, described }: { id: string; rows: Plan[]; onChange: (rows: Plan[]) => void; described: object }) {
  const set = (index: number, patch: Partial<Plan>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  return (
    <div className="proposal-rows">
      {rows.map((row, index) => (
        <div className="proposal-row is-plan" key={index}>
          <input
            id={index === 0 ? id : undefined}
            className="brief-input"
            aria-label={`Plan ${index + 1} name`}
            placeholder="Plan name"
            maxLength={80}
            value={row.name}
            onChange={(event) => set(index, { name: event.target.value })}
            {...(index === 0 ? described : {})}
          />
          <input
            className="brief-input"
            aria-label={`Plan ${index + 1} minimum deposit in tBTC`}
            placeholder="Min"
            inputMode="decimal"
            maxLength={20}
            value={row.min}
            onChange={(event) => set(index, { min: event.target.value })}
          />
          <input
            className="brief-input"
            aria-label={`Plan ${index + 1} maximum deposit in tBTC`}
            placeholder="Max"
            inputMode="decimal"
            maxLength={20}
            value={row.max}
            onChange={(event) => set(index, { max: event.target.value })}
          />
          <button
            type="button"
            className="proposal-icon"
            aria-label={`Remove plan ${index + 1}`}
            disabled={rows.length === 1}
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
      {rows.length < 10 && (
        <button type="button" className="chip" onClick={() => onChange([...rows, { name: '', min: '', max: '' }])}>
          + Add a plan
        </button>
      )}
    </div>
  )
}

function SortableInput({
  id,
  rows,
  placeholder,
  onChange,
  described,
}: {
  id: string
  rows: string[]
  placeholder?: string
  onChange: (rows: string[]) => void
  described: object
}) {
  return (
    <div className="proposal-rows">
      {rows.map((row, index) => (
        <div className="proposal-row is-sortable" key={index}>
          <span className="mono" aria-hidden="true">
            {index + 1}
          </span>
          <input
            id={index === 0 ? id : undefined}
            className="brief-input"
            aria-label={`Practice area ${index + 1}`}
            placeholder={index === 0 ? placeholder : undefined}
            maxLength={120}
            value={row}
            onChange={(event) => onChange(rows.map((item, i) => (i === index ? event.target.value : item)))}
            {...(index === 0 ? described : {})}
          />
          <button
            type="button"
            className="proposal-icon"
            aria-label={`Move practice area ${index + 1} up`}
            disabled={index === 0}
            onClick={() => onChange(move(rows, index, index - 1))}
          >
            <ArrowUp size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="proposal-icon"
            aria-label={`Move practice area ${index + 1} down`}
            disabled={index === rows.length - 1}
            onClick={() => onChange(move(rows, index, index + 1))}
          >
            <ArrowDown size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="proposal-icon"
            aria-label={`Remove practice area ${index + 1}`}
            disabled={rows.length === 1}
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
      {rows.length < 15 && (
        <button type="button" className="chip" onClick={() => onChange([...rows, ''])}>
          + Add a practice area
        </button>
      )}
    </div>
  )
}

export function ProposalField({ field, id, value, file, error, onChange, onFile }: Props) {
  const errorId = `${id}-error`
  const described = error ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {}
  const className = field.full ? 'brief-field full' : 'brief-field'
  const label = `${field.label}${field.required ? ' *' : ''}`
  const message = error ? (
    <p className="brief-error" id={errorId}>
      {error}
    </p>
  ) : null

  const single = (control: ReactNode) => (
    <div className={className}>
      <label className="brief-label mono" htmlFor={id}>
        {label}
      </label>
      {control}
      {message}
    </div>
  )
  const group = (control: ReactNode, role: 'group' | 'radiogroup' = 'group') => (
    <div className={className} role={role} aria-labelledby={`${id}-label`} {...(role === 'radiogroup' && field.required ? { 'aria-required': true } : {})}>
      <span className="brief-label mono" id={`${id}-label`}>
        {label}
      </span>
      {control}
      {message}
    </div>
  )

  switch (field.kind) {
    case 'textarea':
      return single(
        <textarea id={id} className="brief-input" rows={4} value={value as string} onChange={(event) => onChange(event.target.value)} {...described} />,
      )
    case 'select':
      return single(
        <select
          id={id}
          className="brief-input"
          value={value as string}
          aria-required={field.required}
          onChange={(event) => onChange(event.target.value)}
          {...described}
        >
          <option value="">Choose a range</option>
          {field.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>,
      )
    case 'radio':
    case 'checks': {
      const isRadio = field.kind === 'radio'
      const chosen = value as string | string[]
      return group(
        <div className="chip-row">
          {field.options.map((option, index) => {
            const checked = isRadio ? chosen === option : chosen.includes(option)
            return (
              <label className="chip proposal-choice" key={option}>
                <input
                  id={index === 0 ? id : undefined}
                  type={isRadio ? 'radio' : 'checkbox'}
                  name={id}
                  checked={checked}
                  onChange={() =>
                    onChange(
                      isRadio ? option : checked ? (chosen as string[]).filter((item) => item !== option) : [...(chosen as string[]), option],
                    )
                  }
                  {...described}
                />
                {option}
              </label>
            )
          })}
        </div>,
        isRadio ? 'radiogroup' : 'group',
      )
    }
    case 'consent':
      return (
        <div className={className}>
          <label className="proposal-consent">
            <input
              id={id}
              type="checkbox"
              checked={value as boolean}
              aria-required={field.required}
              onChange={(event) => onChange(event.target.checked)}
              {...described}
            />
            <span>{label}</span>
          </label>
          {message}
        </div>
      )
    case 'file':
      return (
        <div className={className}>
          <label className="brief-label mono" htmlFor={id}>
            {label}
          </label>
          <input
            // A new key clears the browser's own file name when the file is removed.
            key={file ? 'chosen' : 'empty'}
            id={id}
            className={file ? 'visually-hidden' : 'brief-input proposal-file'}
            tabIndex={file ? -1 : undefined}
            type="file"
            accept={field.extensions.map((extension) => `.${extension}`).join(',')}
            onChange={(event) => onFile(event.target.files?.[0] ?? null)}
            {...(error ? described : { 'aria-describedby': `${id}-hint` })}
          />
          {file && (
            <div className="proposal-file-chosen">
              <span>{file.name}</span>
              <button type="button" className="chip" onClick={() => onFile(null)}>
                Remove<span className="visually-hidden"> {file.name}</span>
              </button>
            </div>
          )}
          <span className="proposal-hint" id={`${id}-hint`}>
            {field.extensions.includes('pdf') ? 'PDF, DOCX or image' : 'PNG, JPG or WEBP'}, up to 10 MB
          </span>
          {message}
        </div>
      )
    case 'plans':
      return group(<PlansInput id={id} rows={value as Plan[]} onChange={onChange} described={described} />)
    case 'sortable':
      return group(
        <SortableInput id={id} rows={value as string[]} placeholder={field.placeholder} onChange={onChange} described={described} />,
      )
    default:
      return single(
        <input
          id={id}
          className="brief-input"
          type={field.kind === 'number' ? 'text' : field.kind}
          inputMode={field.kind === 'number' ? 'numeric' : undefined}
          placeholder={field.placeholder}
          value={value as string}
          aria-required={field.required}
          onChange={(event) => onChange(event.target.value)}
          {...described}
        />,
      )
  }
}

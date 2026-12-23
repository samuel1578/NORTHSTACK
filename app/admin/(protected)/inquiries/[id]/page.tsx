import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'
import { InquiryControls } from '@/components/admin/inquiry-controls'
import { Received, StatusPill } from '@/components/admin/inquiry-parts'
import { contactClientUrl, formatDateTime, isUuid, parseLinks, type Inquiry } from '@/lib/inquiries'
import { openInquiry } from '@/lib/inquiries-server'

export const metadata: Metadata = { title: 'Inquiry' }

const SIGNAL_LABELS: Record<string, string> = {
  slow_or_missing_timer: 'Form timer was missing or over 6 hours',
}

type Props = { params: Promise<{ id: string }> }

function Chips({ items }: { items: string[] }) {
  if (items.length === 0) return '—'
  return (
    <ul className="admin-chips">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function ReferenceLinks({ text }: { text: string }) {
  if (!text) return '—'
  return (
    <ul className="admin-links">
      {parseLinks(text).map((part, index) => (
        <li key={index}>
          {part.href ? (
            <a href={part.href} target="_blank" rel="noopener noreferrer nofollow">
              {part.text} ↗
            </a>
          ) : (
            part.text
          )}
        </li>
      ))}
    </ul>
  )
}

function emailDelivery(inquiry: Inquiry): string {
  const notified = inquiry.notified_at ? `Notified ${formatDateTime(inquiry.notified_at)}` : 'Notification not sent'
  const confirmed = inquiry.confirmation_sent_at
    ? `Confirmation sent ${formatDateTime(inquiry.confirmation_sent_at)}`
    : inquiry.email
      ? 'Confirmation not sent'
      : 'No confirmation (no email given)'
  return `${notified} · ${confirmed}`
}

export default async function InquiryPage({ params }: Props) {
  const { id } = await params
  if (!isUuid(id)) notFound()
  const inquiry = await openInquiry(id)
  if (!inquiry) notFound()

  const now = new Date().getTime()
  const signals = inquiry.spam_signals.map((signal) => SIGNAL_LABELS[signal] ?? signal).join(', ')
  const fields: Array<[label: string, value: ReactNode, full?: boolean]> = [
    ['Services', <Chips key="services" items={inquiry.services} />, true],
    ['Features', <Chips key="features" items={inquiry.features} />, true],
    ['Budget', inquiry.budget || '—'],
    ['Timeline', inquiry.timeline || '—'],
    ['About the project', <p key="about" className="admin-prose">{inquiry.about || '—'}</p>, true],
    ['Reference links', <ReferenceLinks key="links" text={inquiry.reference_links} />, true],
    ['Name', inquiry.name],
    ['Business', inquiry.business || '—'],
    ['WhatsApp', inquiry.whatsapp],
    ['Email', inquiry.email || '—'],
    ['Reply by', inquiry.reply_by],
    ['Sent from', inquiry.source_path],
    ['Received', <Received key="received" iso={inquiry.created_at} now={now} />],
    ['Last updated', <Received key="updated" iso={inquiry.updated_at} now={now} />],
    ...(signals ? [['Spam signals', signals, true] as [string, ReactNode, boolean]] : []),
  ]

  return (
    <AdminShell title="Inquiries">
      <p className="admin-label">
        <Link href="/admin/inquiries">← All inquiries</Link>
      </p>
      <AdminHeader eyebrow={`Inbox / ${inquiry.reference}`} title={inquiry.name} action={<StatusPill status={inquiry.status} />} />

      <div className="admin-actions">
        <a className="admin-button" href={contactClientUrl(inquiry)} target="_blank" rel="noopener noreferrer">
          WhatsApp ↗
        </a>
        {inquiry.email && (
          <a
            className="admin-button secondary"
            href={`mailto:${encodeURIComponent(inquiry.email).replace('%40', '@')}?subject=${encodeURIComponent(`Re: ${inquiry.reference}`)}`}
          >
            Email
          </a>
        )}
        <a className="admin-button secondary" href={`tel:${inquiry.whatsapp}`}>
          Call
        </a>
      </div>

      <div className="admin-section">
        <h2>Brief</h2>
        <dl className="admin-details">
          {fields.map(([label, value, full]) => (
            <div key={label} className={full ? 'full' : undefined}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <InquiryControls id={inquiry.id} status={inquiry.status} notes={inquiry.admin_notes} />

      <div className="admin-section">
        <h2>Email delivery</h2>
        <p className="admin-note">{emailDelivery(inquiry)}</p>
        {inquiry.email_error && <p className="admin-note admin-error">{inquiry.email_error}</p>}
      </div>
    </AdminShell>
  )
}

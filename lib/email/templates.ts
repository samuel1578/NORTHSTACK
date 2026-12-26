import type { QuoteBrief } from '@/lib/quote'
import { contactClientUrl } from '@/lib/inquiries'
import { FORMS, answerRows, type Answers, type FileInfo, type ProjectType } from '@/lib/proposal-forms'
import { site, whatsappUrl } from '@/lib/site'

export type EmailBrief = QuoteBrief & { id: string; reference: string }
export type EmailContent = { subject: string; html: string; text: string }

const INK = '#1B1B1B'
const CREAM = '#FDF6E8'
const LINE = '#DDD4C2'
const MUTED = '#5E5A50'

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ENTITIES[character])

type Row = [label: string, value: string]
type Link = { label: string; href: string }

/** One layout for both emails, as HTML and as text. Everything passed in is plain text and is escaped here. */
function layout({ heading, intro, rows, links, footer }: { heading: string; intro: string[]; rows: Row[]; links: Link[]; footer: string }) {
  const filled = rows.filter(([, value]) => value)
  const cell = `padding:10px 0;border-bottom:1px solid ${LINE};vertical-align:top;font-size:14px;line-height:1.5`
  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:${CREAM};color:${INK};font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;border:1px solid ${INK}">
<tr><td style="background:${INK};color:${CREAM};padding:18px 24px;font-size:13px;letter-spacing:1px">${escapeHtml(site.name.toUpperCase())}</td></tr>
<tr><td style="padding:28px 24px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2">${escapeHtml(heading)}</h1>
${intro.map((text) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.5">${escapeHtml(text)}</p>`).join('\n')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;border-top:1px solid ${LINE}">
${filled
  .map(
    ([label, value]) =>
      `<tr><td width="34%" style="${cell};color:${MUTED}">${escapeHtml(label)}</td><td style="${cell}">${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`,
  )
  .join('\n')}
</table>
${links
  .map(
    ({ label, href }) =>
      `<p style="margin:0 0 10px"><a href="${escapeHtml(href)}" style="display:inline-block;background:${INK};color:${CREAM};padding:12px 18px;font-size:14px;text-decoration:none">${escapeHtml(label)}</a></p>`,
  )
  .join('\n')}
<p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:${MUTED}">${escapeHtml(footer)}</p>
</td></tr></table>
</td></tr></table>
</body>
</html>`
  const text = [
    heading,
    ...intro,
    filled.map(([label, value]) => `${label}: ${value}`).join('\n'),
    links.map(({ label, href }) => `${label}: ${href}`).join('\n'),
    footer,
  ].join('\n\n')
  return { html, text }
}

/** To the studio: the whole brief, with links to open it and to message the client. */
export function adminNotification(brief: EmailBrief, siteUrl: string): EmailContent {
  return {
    subject: `New brief ${brief.reference} — ${brief.name}${brief.business ? ` · ${brief.business}` : ''}`,
    ...layout({
      heading: `New brief ${brief.reference}`,
      intro: [`${brief.name} would like a reply by: ${brief.replyBy}.`],
      rows: [
        ['Services', brief.services.join(', ')],
        ['Features', brief.features.join(', ')],
        ['Budget', brief.budget],
        ['Timeline', brief.timeline],
        ['About the project', brief.about],
        ['Reference links', brief.references],
        ['Name', brief.name],
        ['Business', brief.business],
        ['WhatsApp', brief.whatsapp],
        ['Email', brief.email],
        ['Reply by', brief.replyBy],
      ],
      links: [
        { label: 'Open in admin', href: `${siteUrl}/admin/inquiries/${brief.id}` },
        { label: 'Message on WhatsApp', href: contactClientUrl(brief) },
      ],
      footer: brief.email ? 'Replying to this email goes to the client.' : 'The client left no email address.',
    }),
  }
}

/** To the client. The summary only repeats fixed options, so the form cannot be used to send strangers free text. */
export function clientConfirmation(brief: EmailBrief): EmailContent {
  const whatsapp = whatsappUrl(`Hi NorthStack, I sent brief ${brief.reference}.`)
  return {
    subject: `We've got your brief (${brief.reference})`,
    ...layout({
      heading: "We've got your brief",
      intro: [`Hi ${brief.name},`, 'Thanks for the details. Samuel will reply within one working day.'],
      rows: [
        ['Reference', brief.reference],
        ['Services', brief.services.join(', ')],
        ['Features', brief.features.join(', ')],
        ['Timeline', brief.timeline],
      ],
      links: whatsapp ? [{ label: 'Continue on WhatsApp', href: whatsapp }] : [],
      footer: `You got this because this address was entered on the ${site.shortName} contact form. If that wasn't you, ignore it.`,
    }),
  }
}

/** To the studio: every answer from one proposal form. */
export function proposalNotification(submission: {
  id: string
  reference: string
  type: ProjectType
  answers: Answers
  files: FileInfo[]
}): EmailContent {
  const { short, title } = FORMS[submission.type]
  return {
    subject: `Proposal answers ${submission.reference} — ${short}: ${title}`,
    ...layout({
      heading: `Proposal answers ${submission.reference}`,
      intro: [`${short}: ${title}.`],
      rows: [...answerRows(submission.type, submission.answers), ['Files', submission.files.map((file) => file.name).join('\n')]],
      links: [],
      footer: `Files are in Supabase Storage, bucket proposal-files, in the folder named ${submission.id}.`,
    }),
  }
}

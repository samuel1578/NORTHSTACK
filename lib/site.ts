import type { Metadata } from 'next'

export type SiteContact = {
  email: string | null
  /** International format, any punctuation. Only digits are used for the wa.me link. */
  whatsapp: string | null
  /** Display name of the WhatsApp Business account. */
  whatsappName: string | null
  /** International format, any punctuation. Only digits are used for the tel: link. */
  phone: string | null
  github: string | null
  linkedin: string | null
}

export type SiteConfig = {
  name: string
  shortName: string
  description: string
  url: string
  city: string
  country: string
  timeZone: string
  availability: { open: boolean; label: string }
  /** Studio hours, shown next to the phone line. */
  hours: string
  /** Promised response time, in one sentence. */
  replyNote: string
  currentlyBuilding: string | null
  contact: SiteContact
}

const productionUrl = 'https://www.northstackgh.tech'

/**
 * The site's public address, without a trailing slash. A production build never uses localhost,
 * because share images, the sitemap and email links would then point at the visitor's own machine.
 */
export function resolveSiteUrl(): string {
  const url = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')
  const isLocal = !url || /^https?:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(url)
  if (!isLocal) return url
  return process.env.NODE_ENV === 'production' ? productionUrl : url || 'http://localhost:3000'
}

export const site: SiteConfig = {
  name: 'NorthStack Collective',
  shortName: 'NorthStack',
  description: 'Product design, engineering, and digital systems by NorthStack Collective.',
  url: resolveSiteUrl(),
  city: 'Accra',
  country: 'Ghana',
  timeZone: 'Africa/Accra',
  availability: { open: true, label: 'Available for select collaborations' },
  hours: 'Mon–Sat · 8:00–20:00 GMT',
  replyNote: 'We reply within one working day.',
  currentlyBuilding: null,
  contact: {
    email: 'sagyenim12@gmail.com',
    whatsapp: '+233 50 564 3297',
    whatsappName: 'NorthStack Technologies',
    phone: '+233 50 564 3297',
    github: 'https://github.com/samuel1578',
    linkedin: null,
  },
}

const digitsOf = (value: string) => value.replace(/\D/g, '')

/** wa.me link to the studio's WhatsApp, optionally with a prefilled message. Every WhatsApp link on the site uses this. */
export function whatsappUrl(text?: string): string | null {
  const digits = site.contact.whatsapp ? digitsOf(site.contact.whatsapp) : ''
  if (!digits) return null
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

/** Default opening message for WhatsApp links. */
export const whatsappGreeting = 'Hi NorthStack, I found you on your website and want to talk about a project.'

/** A Ghana number in local format, e.g. "+233 50 564 3297" → "050 564 3297". Other numbers are returned as given. */
export function localPhone(international: string): string {
  const digits = digitsOf(international)
  if (!/^233\d{9}$/.test(digits)) return international
  const local = `0${digits.slice(3)}`
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`
}

/** Local studio time for status readouts, e.g. "ACCRA 14:32 GMT". */
export function siteClock(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: site.timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'short',
  }).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? ''
  return `${site.city} ${part('hour')}:${part('minute')} ${part('timeZoneName')}`.toUpperCase()
}

/** Short availability word for tight spaces; the full label when closed. */
export const availabilityShort = site.availability.open ? 'Available' : site.availability.label

export type ContactLink = {
  key: keyof SiteContact
  label: string
  href: string
  /** Human-readable value, e.g. "github.com/samuel1578". */
  display: string
  external: boolean
}

const stripProtocol = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '')

/** Contact channels that are configured. Null values are skipped, never rendered as dead links. */
export function getContactLinks(contact: SiteContact = site.contact): ContactLink[] {
  const links: ContactLink[] = []

  if (contact.email) {
    links.push({ key: 'email', label: 'Email', href: `mailto:${contact.email}`, display: contact.email, external: false })
  }
  if (contact.whatsapp) {
    const digits = digitsOf(contact.whatsapp)
    if (digits) {
      links.push({ key: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/${digits}`, display: contact.whatsapp, external: true })
    }
  }
  if (contact.phone) {
    const digits = digitsOf(contact.phone)
    if (digits) {
      links.push({ key: 'phone', label: 'Call', href: `tel:+${digits}`, display: contact.phone, external: false })
    }
  }
  if (contact.linkedin) {
    links.push({ key: 'linkedin', label: 'LinkedIn', href: contact.linkedin, display: stripProtocol(contact.linkedin), external: true })
  }
  if (contact.github) {
    links.push({ key: 'github', label: 'GitHub', href: contact.github, display: stripProtocol(contact.github), external: true })
  }

  return links
}

export const defaultTitle = `${site.name} — Digital Systems Archive`

export const openGraphDefaults = {
  type: 'website',
  siteName: site.name,
  locale: 'en_GH',
} as const

export type MetadataImage = { url: string; width?: number; height?: number; alt?: string }

/** Per-page metadata. The root title template appends the site name to `title`. */
export function pageMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string
  description: string
  path: string
  image?: MetadataImage
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...openGraphDefaults,
      title: `${title} — ${site.name}`,
      description,
      url: path,
      ...(image ? { images: [image] } : {}),
    },
    ...(image ? { twitter: { card: 'summary_large_image', images: [image] } } : {}),
  }
}

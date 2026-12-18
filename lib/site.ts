import type { Metadata } from 'next'

export type SiteContact = {
  email: string | null
  /** International format, any punctuation. Only digits are used for the wa.me link. */
  whatsapp: string | null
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
  currentlyBuilding: string | null
  contact: SiteContact
}

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export const site: SiteConfig = {
  name: 'NorthStack Collective',
  shortName: 'NorthStack',
  description: 'Product design, engineering, and digital systems by NorthStack Collective.',
  url: rawUrl.replace(/\/+$/, ''),
  city: 'Accra',
  country: 'Ghana',
  timeZone: 'Africa/Accra',
  availability: { open: true, label: 'Available for select collaborations' },
  currentlyBuilding: null,
  contact: {
    email: null,
    whatsapp: null,
    github: 'https://github.com/samuel1578',
    linkedin: null,
  },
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
    const digits = contact.whatsapp.replace(/\D/g, '')
    if (digits) {
      links.push({ key: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/${digits}`, display: contact.whatsapp, external: true })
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

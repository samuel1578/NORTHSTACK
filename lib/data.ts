import { projectGroups, projects, type Delivery, type Project } from './projects'

export { projectGroups, projects } from './projects'
export type { Delivery, Project, ProjectGroup, Tier } from './projects'

export type Capability = readonly [number: string, title: string, body: string]

export const capabilities: Capability[] = [
  ['01', 'Product Design', 'UX architecture, product flows, interaction systems, interface design'],
  ['02', 'Frontend Engineering', 'React, Next.js, TypeScript, responsive implementation'],
  ['03', 'Backend Systems', 'Supabase, Appwrite, authentication, data architecture, APIs'],
  ['04', 'Product Development', 'Discovery through implementation and production'],
]

/* Public access: only published records, sorted by `order`. Public pages must use these helpers. */

const byOrder = (a: Project, b: Project) => a.order - b.order

export function getPublishedProjects(): Project[] {
  return projects.filter((project) => project.status === 'published').sort(byOrder)
}

/** Featured means the flagship tier. */
export function getFeaturedProjects(limit?: number): Project[] {
  const featured = getPublishedProjects().filter((project) => project.tier === 'flagship')
  return limit === undefined ? featured : featured.slice(0, limit)
}

export function getPublishedProject(slug: string): Project | undefined {
  return getPublishedProjects().find((project) => project.slug === slug)
}

/** The published record after `slug` in display order, wrapping around. Undefined when fewer than two are published. */
export function getNextPublishedProject(slug: string): Project | undefined {
  const published = getPublishedProjects()
  if (published.length < 2) return undefined
  const index = published.findIndex((project) => project.slug === slug)
  if (index === -1) return undefined
  return published[(index + 1) % published.length]
}

/* Admin access: any status. The id is the slug. */

export function getProjectById(id: string): Project | undefined {
  return projects.find((project) => project.id === id)
}

/* Display helpers */

export const deliveryLabels: Record<Delivery, string> = { live: 'Live', 'in-build': 'In build' }

/** "https://www.pdrome.org" → "pdrome.org" */
export function displayDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/* Navigation */

export type NavItem = { number: string; label: string; href: string }

export const navItems: NavItem[] = [
  { number: '01', label: 'Index', href: '/' },
  { number: '02', label: 'Work', href: '/work' },
  { number: '03', label: 'Profile', href: '/profile' },
  { number: '04', label: 'Lab', href: '/lab' },
  { number: '05', label: 'Contact', href: '/contact' },
]

/** `live` sections read real data; the rest are previews with static content. */
export type AdminNavItem = readonly [label: string, href: string, state: 'live' | 'preview']

export const adminNav: AdminNavItem[] = [
  ['Overview', '/admin', 'live'],
  ['Inquiries', '/admin/inquiries', 'live'],
  ['Visitors', '/admin/visitors', 'live'],
  ['Projects', '/admin/projects', 'preview'],
  ['Media Library', '/admin/media', 'preview'],
  ['Taxonomy', '/admin/taxonomy', 'preview'],
  ['Homepage Curation', '/admin/homepage', 'preview'],
  ['Site Settings', '/admin/site-settings', 'preview'],
]

export const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' ')

/* Lab placeholders (the Lab page is the only user of the gradient art). */

export const artStyles: Record<string, string> = {
  brytwin: 'linear-gradient(140deg, #16243c 0%, #5578a7 49%, #9db9ff 50%, #e0e9f7 51%, #304965 100%)',
  experiment: 'linear-gradient(145deg, #271e35 0%, #845d9d 46%, #e6b9ff 47%, #f0e3ef 48%, #4f365e 100%)',
}

export function projectArt(kind: string): { background: string } {
  return { background: artStyles[kind] ?? artStyles.experiment }
}

/* Admin mock */

export const adminProjects: Project[] = [...projects].sort(byOrder)

/** The next free archive code, e.g. "NS-009". */
export function nextArchiveCode(): string {
  const highest = Math.max(0, ...projects.map((project) => Number(project.archiveCode.replace(/\D/g, '')) || 0))
  return `NS-${String(highest + 1).padStart(3, '0')}`
}

export const archiveBlocks: string[] = ['Hero', 'Rich Text', 'Heading', 'Full-width Image', 'Two-column Media', 'Gallery', 'Video', 'Metrics', 'Architecture', 'Quote', 'Tech Stack']

const unique = (values: string[]) => Array.from(new Set(values)).sort((a, b) => a.localeCompare(b))

/** Derived from the project records, so it can't drift from them. */
export const taxonomy: Record<string, string[]> = {
  Groups: projectGroups.filter((group) => projects.some((project) => project.group === group.value)).map((group) => group.label),
  Sectors: unique(projects.map((project) => project.sector)),
  Tags: unique(projects.flatMap((project) => project.tags)),
  Technologies: unique(projects.flatMap((project) => project.stack)),
}

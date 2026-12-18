export type ProjectStatus = 'draft' | 'published' | 'archived'

export type ProjectGroup = 'product' | 'commerce' | 'systems' | 'experiments'

export const projectGroups: { value: ProjectGroup; label: string }[] = [
  { value: 'product', label: 'Product' },
  { value: 'commerce', label: 'Commerce' },
  { value: 'systems', label: 'Systems' },
  { value: 'experiments', label: 'Experiments' },
]

export type Project = {
  id: string
  archiveCode: string
  slug: string
  title: string
  year: number
  category: string
  group: ProjectGroup
  tagline?: string
  summary: string
  status: ProjectStatus
  featured: boolean
  roles: string[]
  technologies: string[]
  /** A key into `artStyles`, or a path under /public (starting with `/`) for a real image. */
  coverImage: string
  liveUrl?: string
  accent: string
}

export const projects: Project[] = [
  { id: '1', archiveCode: 'NS-001', slug: 'pleasuredrome', title: 'PleasureDrome', year: 2026, category: 'Membership / Community Platform', group: 'product', tagline: 'A private club for public joy.', summary: 'A membership system designed around belonging, discovery, and a more generous kind of digital community.', status: 'published', featured: true, roles: ['Product Design', 'Frontend', 'Backend Systems'], technologies: ['Next.js', 'Appwrite', 'Paystack'], coverImage: 'pleasure', accent: '#d7ff64' },
  { id: '2', archiveCode: 'NS-002', slug: 'hammah', title: 'Hammah', year: 2026, category: 'Fashion Commerce System', group: 'commerce', tagline: 'Commerce with a considered point of view.', summary: 'A fashion commerce system where editorial storytelling and a precise purchasing flow occupy the same space.', status: 'published', featured: true, roles: ['Product Design', 'Frontend Engineering', 'Commerce Architecture'], technologies: ['Next.js', 'Supabase', 'Cloudflare R2'], coverImage: 'hammah', accent: '#ffb49a' },
  { id: '3', archiveCode: 'NS-003', slug: 'brytwin-homes', title: 'BryTwin Homes', year: 2026, category: 'Property / Construction', group: 'product', tagline: 'A clearer way to find ground.', summary: 'A property experience that turns a complex, high-consideration journey into a confident sequence of decisions.', status: 'published', featured: true, roles: ['Product Design', 'Frontend Development'], technologies: ['React', 'TypeScript', 'Vercel'], coverImage: 'brytwin', accent: '#9db9ff' },
  { id: '4', archiveCode: 'NS-004', slug: 'experimental-system', title: 'Experimental System', year: 2026, category: 'Creative Technology', group: 'experiments', tagline: 'Notes from the edge of the interface.', summary: 'A collection of small studies in motion, interaction, and the quiet intelligence of designed systems.', status: 'draft', featured: false, roles: ['Interaction Design', 'Engineering'], technologies: ['React', 'TypeScript', 'Canvas'], coverImage: 'experiment', accent: '#e6b9ff' },
]

export type Capability = readonly [number: string, title: string, body: string]

export const capabilities: Capability[] = [
  ['01', 'Product Design', 'UX architecture, product flows, interaction systems, interface design'],
  ['02', 'Frontend Engineering', 'React, Next.js, TypeScript, responsive implementation'],
  ['03', 'Backend Systems', 'Supabase, Appwrite, authentication, data architecture, APIs'],
  ['04', 'Product Development', 'Discovery through implementation and production'],
]

/* Public access: only published records. Public pages must use these helpers, never `projects` directly. */

export function getPublishedProjects(): Project[] {
  return projects.filter((project) => project.status === 'published')
}

export function getFeaturedProjects(limit?: number): Project[] {
  const featured = getPublishedProjects().filter((project) => project.featured)
  return limit === undefined ? featured : featured.slice(0, limit)
}

export function getPublishedProject(slug: string): Project | undefined {
  return getPublishedProjects().find((project) => project.slug === slug)
}

/** The published record after `slug`, wrapping around. Undefined when fewer than two are published. */
export function getNextPublishedProject(slug: string): Project | undefined {
  const published = getPublishedProjects()
  if (published.length < 2) return undefined
  const index = published.findIndex((project) => project.slug === slug)
  if (index === -1) return undefined
  return published[(index + 1) % published.length]
}

/* Admin access: any status. */

export function getProjectById(id: string): Project | undefined {
  return projects.find((project) => project.id === id)
}

export const navItems: NavItem[] = [
  { number: '01', label: 'Index', href: '/' },
  { number: '02', label: 'Work', href: '/work' },
  { number: '03', label: 'Profile', href: '/profile' },
  { number: '04', label: 'Lab', href: '/lab' },
  { number: '05', label: 'Contact', href: '/contact' },
]

export type NavItem = { number: string; label: string; href: string }

export type AdminNavItem = readonly [label: string, href: string]

export const adminNav: AdminNavItem[] = [
  ['Overview', '/admin'],
  ['Projects', '/admin/projects'],
  ['Media Library', '/admin/media'],
  ['Taxonomy', '/admin/taxonomy'],
  ['Homepage Curation', '/admin/homepage'],
  ['Site Settings', '/admin/site-settings'],
]

export const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' ')

export const artStyles: Record<string, string> = {
  pleasure: 'linear-gradient(135deg, #20251d 0%, #596c42 43%, #d7ff64 44%, #f2f3df 45%, #a8b3a0 100%)',
  hammah: 'linear-gradient(125deg, #321e28 0%, #a65763 42%, #ffb49a 43%, #ead7d1 44%, #5d3540 100%)',
  brytwin: 'linear-gradient(140deg, #16243c 0%, #5578a7 49%, #9db9ff 50%, #e0e9f7 51%, #304965 100%)',
  experiment: 'linear-gradient(145deg, #271e35 0%, #845d9d 46%, #e6b9ff 47%, #f0e3ef 48%, #4f365e 100%)',
}

/** Background for a cover: an image path under /public, or one of the gradient placeholders. */
export function projectArt(cover: string): { background: string } {
  if (cover.startsWith('/')) return { background: `center / cover no-repeat url(${JSON.stringify(cover)})` }
  return { background: artStyles[cover] ?? artStyles.experiment }
}

export const adminProjects = projects.map((project, index) => ({ ...project, updated: `0${index + 2}.06.2026` }))

export const archiveBlocks: string[] = ['Hero', 'Rich Text', 'Heading', 'Full-width Image', 'Two-column Media', 'Gallery', 'Video', 'Metrics', 'Architecture', 'Quote', 'Tech Stack']

export const taxonomy: Record<string, string[]> = {
  Technologies: ['Next.js', 'React', 'TypeScript', 'Supabase', 'Appwrite', 'Cloudflare R2'],
  Roles: ['Product Design', 'Frontend Engineering', 'Backend Systems'],
  Capabilities: ['Product Design', 'Frontend Engineering', 'Product Development'],
  Industries: ['Commerce', 'Community', 'Property', 'Creative Technology'],
  Tags: ['Featured', 'Archive', 'Systems', 'Experimental'],
}

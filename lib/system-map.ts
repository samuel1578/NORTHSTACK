// The relations between published projects, their capabilities and their main technologies.
// Pure data: no React, no DOM.

import { capabilityLabels, type Capability, type Project } from './projects'

export type TechnologyId =
  | 'nextjs' | 'vite' | 'supabase' | 'appwrite' | 'cloudflare'
  | 'paystack' | 'brevo' | 'formspree' | 'vercel' | 'motion'

/** The only stack items that become map nodes. Anything not listed here is ignored. */
export const technologies: { id: TechnologyId; label: string; aliases: string[] }[] = [
  { id: 'nextjs', label: 'Next.js', aliases: ['Next.js'] },
  { id: 'vite', label: 'Vite', aliases: ['Vite'] },
  { id: 'supabase', label: 'Supabase', aliases: ['Supabase'] },
  { id: 'appwrite', label: 'Appwrite', aliases: ['Appwrite'] },
  { id: 'cloudflare', label: 'Cloudflare', aliases: ['Cloudflare', 'Cloudflare R2'] },
  { id: 'paystack', label: 'Paystack', aliases: ['Paystack'] },
  { id: 'brevo', label: 'Brevo', aliases: ['Brevo'] },
  { id: 'formspree', label: 'Formspree', aliases: ['Formspree'] },
  { id: 'vercel', label: 'Vercel', aliases: ['Vercel', 'Vercel Cron'] },
  { id: 'motion', label: 'Motion', aliases: ['Motion', 'Framer Motion'] },
]

/** Where a technology id differs from its key in `technologyCopy` (lib/system-map-copy.ts). */
export const technologyCopyKeys: Partial<Record<TechnologyId, string>> = { nextjs: 'next.js' }
export const technologyCopyKey = (id: TechnologyId) => technologyCopyKeys[id] ?? id

const technologyByAlias =new Map(technologies.flatMap((tech) => tech.aliases.map((alias) => [alias, tech.id] as const)))
const technologyLabels = Object.fromEntries(technologies.map((tech) => [tech.id, tech.label])) as Record<TechnologyId, string>

export const isCapability = (value: string | null): value is Capability =>
  value !== null && Object.prototype.hasOwnProperty.call(capabilityLabels, value)
export const isTechnology = (value: string | null): value is TechnologyId =>
  value !== null && Object.prototype.hasOwnProperty.call(technologyLabels, value)
export const technologyLabel = (id: TechnologyId) => technologyLabels[id]

/** A project's technologies from the allowlist, each once, in allowlist order. */
export function projectTechnologies(project: Project): TechnologyId[] {
  const found = new Set(project.stack.map((item) => technologyByAlias.get(item)).filter((id) => id !== undefined))
  return technologies.map((tech) => tech.id).filter((id) => found.has(id))
}

export type MapNodeKind = 'capability' | 'project' | 'technology'

export type MapNode = {
  /** `cap:cms`, `project:hammah`, `tech:supabase` */
  id: string
  kind: MapNodeKind
  /** The capability id, project slug or technology id. */
  key: string
  label: string
  /** Connected projects. A project node counts itself: 1. */
  count: number
  href: string
  /** Project nodes only. */
  accent?: string
}

/** Always runs from a project to a capability or a technology. */
export type MapEdge = { id: string; source: string; target: string }

export type SystemMap = {
  nodes: MapNode[]
  capabilities: MapNode[]
  projects: MapNode[]
  technologies: MapNode[]
  edges: MapEdge[]
}

const byCountThenLabel = (a: MapNode, b: MapNode) => b.count - a.count || a.label.localeCompare(b.label)

export function buildSystemMap(input: Project[]): SystemMap {
  const published = input.filter((project) => project.status === 'published').sort((a, b) => a.order - b.order)
  const capCounts = new Map<Capability, number>()
  const techCounts = new Map<TechnologyId, number>()
  const edges: MapEdge[] = []

  for (const project of published) {
    const source = `project:${project.slug}`
    for (const cap of new Set(project.capabilities)) {
      capCounts.set(cap, (capCounts.get(cap) ?? 0) + 1)
      edges.push({ id: `${source}->cap:${cap}`, source, target: `cap:${cap}` })
    }
    for (const tech of projectTechnologies(project)) {
      techCounts.set(tech, (techCounts.get(tech) ?? 0) + 1)
      edges.push({ id: `${source}->tech:${tech}`, source, target: `tech:${tech}` })
    }
  }

  const capabilities: MapNode[] = [...capCounts]
    .map(([cap, count]) => ({
      id: `cap:${cap}`,
      kind: 'capability' as const,
      key: cap,
      label: capabilityLabels[cap],
      count,
      href: `/work?cap=${cap}`,
    }))
    .sort(byCountThenLabel)

  const techNodes: MapNode[] = [...techCounts]
    .map(([tech, count]) => ({
      id: `tech:${tech}`,
      kind: 'technology' as const,
      key: tech,
      label: technologyLabels[tech],
      count,
      href: `/work?tech=${tech}`,
    }))
    .sort(byCountThenLabel)

  const projects: MapNode[] = published.map((project) => ({
    id: `project:${project.slug}`,
    kind: 'project' as const,
    key: project.slug,
    label: project.title,
    count: 1,
    href: `/work/${project.slug}`,
    accent: project.accent,
  }))

  return { nodes: [...capabilities, ...projects, ...techNodes], capabilities, projects, technologies: techNodes, edges }
}

'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { REFORM_EVENT } from '@/components/brand/particle-mark'
import { projectGroups, type Project, type ProjectGroup } from '@/lib/data'
import { capabilityLabels, type Capability } from '@/lib/projects'
import { isCapability, isTechnology, projectTechnologies, technologyLabel, type TechnologyId } from '@/lib/system-map'
import { CapabilityMatrix } from './capability-matrix'
import { ProjectIndex } from './project-index'

const pad = (n: number) => String(n).padStart(2, '0')

type View = 'list' | 'compare'
type Filters = { type: ProjectGroup | null; cap: Capability | null; tech: TechnologyId | null }
type Param = 'type' | 'cap' | 'tech' | 'view'

const NO_FILTERS: Filters = { type: null, cap: null, tech: null }

function groupsWithCounts(projects: Project[]) {
  return projectGroups.map((group) => ({ ...group, count: projects.filter((project) => project.group === group.value).length }))
}

/** cap and tech, combined with AND. Type is applied after, so the group counts reflect these. */
function matchesTraits(project: Project, { cap, tech }: Filters) {
  return (!cap || project.capabilities.includes(cap)) && (!tech || projectTechnologies(project).includes(tech))
}

/** An archive URL with these params (empty values dropped). */
function archiveHref(params: Partial<Record<Param, string | null>>) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value)
  const text = query.toString()
  return text ? `/work?${text}` : '/work'
}

function ArchiveView({
  projects,
  filters,
  view,
  onChange,
}: {
  projects: Project[]
  filters: Filters
  view: View
  onChange?: (patch: Partial<Record<Param, string | null>>) => void
}) {
  const scoped = projects.filter((project) => matchesTraits(project, filters))
  const groups = groupsWithCounts(scoped).filter((group) => group.count > 0 || group.value === filters.type)
  const visible = filters.type ? scoped.filter((project) => project.group === filters.type) : scoped
  const compareView = view === 'compare' ? 'compare' : null

  const traits = [
    filters.cap ? { param: 'cap' as const, label: capabilityLabels[filters.cap] } : null,
    filters.tech ? { param: 'tech' as const, label: technologyLabel(filters.tech) } : null,
  ].filter((trait) => trait !== null)

  return (
    <>
      <div className="archive-toolbar">
        <div className="filters mono" role="group" aria-label="Filter records by type">
          <button type="button" aria-pressed={filters.type === null} onClick={() => onChange?.({ type: null })}>
            All / {pad(scoped.length)}
          </button>
          {groups.map((group) => (
            <button
              type="button"
              key={group.value}
              aria-pressed={filters.type === group.value}
              onClick={() => onChange?.({ type: group.value })}
            >
              {group.label} / {pad(group.count)}
            </button>
          ))}
        </div>
        <div className="view-toggle mono" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'list'} onClick={() => onChange?.({ view: null })}>
            List
          </button>
          <button type="button" aria-pressed={view === 'compare'} onClick={() => onChange?.({ view: 'compare' })}>
            Compare
          </button>
        </div>
      </div>

      {traits.length > 0 && (
        <div className="filter-chips mono">
          <span>Filtered by:</span>
          {traits.map((trait) => (
            <button
              type="button"
              key={trait.param}
              className="filter-chip"
              aria-label={`Remove filter: ${trait.label}`}
              onClick={() => onChange?.({ [trait.param]: null })}
            >
              {trait.label} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="archive-empty">
          <p className="mono">No records match this filter.</p>
          <Link href={archiveHref({ view: compareView })} className="btn-link" scroll={false}>
            Clear filters
          </Link>
        </div>
      ) : view === 'compare' ? (
        <CapabilityMatrix projects={visible} capHref={(cap) => archiveHref({ cap, view: 'compare' })} />
      ) : (
        // Keyed by filter so the reel's position and active record reset when the list changes.
        <ProjectIndex
          key={`${filters.type ?? 'all'}:${filters.cap ?? ''}:${filters.tech ?? ''}`}
          projects={visible}
          headingLevel="h3"
        />
      )}
    </>
  )
}

/** Static render used as the Suspense fallback: the full archive, unfiltered, as a list. */
export function WorkArchiveFallback({ projects }: { projects: Project[] }) {
  return <ArchiveView projects={projects} filters={NO_FILTERS} view="list" />
}

/** The archive with its filters and view synced to `?type=`, `?cap=`, `?tech=` and `?view=`. Must be inside <Suspense>. */
export function WorkArchive({ projects }: { projects: Project[] }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  // Unknown values are ignored: each falls back to unfiltered.
  const type = searchParams.get('type')
  const cap = searchParams.get('cap')
  const tech = searchParams.get('tech')
  const filters: Filters = {
    type: projectGroups.some((group) => group.value === type) && projects.some((p) => p.group === type) ? (type as ProjectGroup) : null,
    cap: isCapability(cap) ? cap : null,
    tech: isTechnology(tech) ? tech : null,
  }
  const view: View = searchParams.get('view') === 'compare' ? 'compare' : 'list'

  // The /work particle N reacts when the visitor changes the filters or the view (not on first render).
  const selection = `${filters.type}|${filters.cap}|${filters.tech}|${view}`
  const lastSelection = useRef(selection)
  useEffect(() => {
    if (lastSelection.current === selection) return
    lastSelection.current = selection
    window.dispatchEvent(new CustomEvent(REFORM_EVENT))
  }, [selection])

  function update(patch: Partial<Record<Param, string | null>>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(patch)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  return <ArchiveView projects={projects} filters={filters} view={view} onChange={update} />
}

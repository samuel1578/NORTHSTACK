'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { projectGroups, type Project, type ProjectGroup } from '@/lib/data'
import { ProjectIndex } from './project-index'

const pad = (n: number) => String(n).padStart(2, '0')

function groupsWithCounts(projects: Project[]) {
  return projectGroups
    .map((group) => ({ ...group, count: projects.filter((project) => project.group === group.value).length }))
    .filter((group) => group.count > 0)
}

function ArchiveView({
  projects,
  active,
  onSelect,
}: {
  projects: Project[]
  active: ProjectGroup | null
  onSelect?: (group: ProjectGroup | null) => void
}) {
  const groups = groupsWithCounts(projects)
  const visible = active ? projects.filter((project) => project.group === active) : projects

  return (
    <>
      <div className="filters mono" role="group" aria-label="Filter records by type">
        <button type="button" aria-pressed={active === null} onClick={() => onSelect?.(null)}>
          All / {pad(projects.length)}
        </button>
        {groups.map((group) => (
          <button
            type="button"
            key={group.value}
            aria-pressed={active === group.value}
            onClick={() => onSelect?.(group.value)}
          >
            {group.label} / {pad(group.count)}
          </button>
        ))}
      </div>
      {/* Keyed by filter so the reel's position and active record reset when the list changes. */}
      <ProjectIndex key={active ?? 'all'} projects={visible} headingLevel="h3" />
    </>
  )
}

/** Static render used as the Suspense fallback: the full archive with "All" selected. */
export function WorkArchiveFallback({ projects }: { projects: Project[] }) {
  return <ArchiveView projects={projects} active={null} />
}

/** The archive with the active filter synced to `?type=`. Must be rendered inside <Suspense>. */
export function WorkArchive({ projects }: { projects: Project[] }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const requested = searchParams.get('type')
  // Only groups that actually have published records are valid; anything else falls back to All.
  const active = groupsWithCounts(projects).find((group) => group.value === requested)?.value ?? null

  function select(group: ProjectGroup | null) {
    const params = new URLSearchParams(searchParams.toString())
    if (group) params.set('type', group)
    else params.delete('type')
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  return <ArchiveView projects={projects} active={active} onSelect={select} />
}

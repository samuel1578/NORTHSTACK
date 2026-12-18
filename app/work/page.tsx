import type { Metadata } from 'next'
import Link from 'next/link'
import { PageFrame } from '@/components/public/archive-shell'
import { getPublishedProjects, projectArt } from '@/lib/data'
import { pageMetadata } from '@/lib/site'

export const metadata: Metadata = pageMetadata({
  title: 'Selected work',
  description: 'The Northstack Collective archive: product, commerce, and systems work we have designed and engineered.',
  path: '/work',
})

// Filters are presentational until Sprint 2 wires them up.
const filters = ['Product', 'Commerce', 'Systems', 'Experiments']

export default function Work() {
  const projects = getPublishedProjects()

  return (
    <PageFrame eyebrow="02 / Archive index" title="Selected work">
      <div className="filters mono">
        <button type="button" className="active">
          All / {String(projects.length).padStart(2, '0')}
        </button>
        {filters.map((filter) => (
          <button type="button" key={filter}>
            {filter}
          </button>
        ))}
      </div>
      <div className="index-table">
        {projects.map((project) => (
          <Link href={`/work/${project.slug}`} className="index-table-row" key={project.id}>
            <span className="muted">{project.archiveCode}</span>
            <strong>{project.title}</strong>
            <span className="category">{project.category}</span>
            <span className="muted">{project.year}</span>
            <div className="project-art" style={projectArt(project.coverImage)} />
          </Link>
        ))}
      </div>
    </PageFrame>
  )
}

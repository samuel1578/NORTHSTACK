import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { ArchiveFooter, ArchiveNav } from '@/components/public/archive-shell'
import { getNextPublishedProject, getPublishedProject, getPublishedProjects, projectArt } from '@/lib/data'
import { pageMetadata } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }

// Only published records are built; anything else (drafts, archived, unknown) is a 404.
export const dynamicParams = false

export function generateStaticParams() {
  return getPublishedProjects().map((project) => ({ slug: project.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = getPublishedProject(slug)
  if (!project) return {}
  return pageMetadata({ title: project.title, description: project.summary, path: `/work/${project.slug}` })
}

const systemLayers = [
  { label: 'Core', name: 'Experience', accent: true },
  { label: 'Layer 01', name: 'Content' },
  { label: 'Layer 02', name: 'Commerce' },
  { label: 'Layer 03', name: 'Data' },
]

export default async function CaseStudy({ params }: Props) {
  const { slug } = await params
  const project = getPublishedProject(slug)
  if (!project) notFound()
  const next = getNextPublishedProject(slug)

  return (
    <>
      <ArchiveNav />
      <main id="main" tabIndex={-1} className="page-frame">
        <section className="case-hero">
          <span className="mono accent-text">{project.archiveCode} / System record</span>
          <h1>{project.title}</h1>
          <div className="case-meta">
            <div>
              <span>Category</span>
              <b>{project.category}</b>
            </div>
            <div>
              <span>Year</span>
              <b>{project.year}</b>
            </div>
            <div>
              <span>Roles</span>
              <b>{project.roles.join(' / ')}</b>
            </div>
            <div>
              <span>Technologies</span>
              <b>{project.technologies.join(' / ')}</b>
            </div>
          </div>
          <div className="case-art art-large" style={projectArt(project.coverImage)} />
        </section>

        <div className="case-content">
          <section>
            <span className="mono">01 / Project overview</span>
            <h2>{project.tagline}</h2>
            <p>{project.summary}</p>
          </section>

          <section>
            <span className="mono">02 / The problem</span>
            <h2>A clearer way through complexity.</h2>
            <p>
              The challenge was to make a high-consideration experience feel immediate without flattening the nuance
              behind it. We mapped the system, found its moments of friction, and built a visual language that could
              hold both confidence and curiosity.
            </p>
          </section>

          <section>
            <span className="mono">03 / The system</span>
            <h2>One connected record.</h2>
            <div className="map-grid">
              {systemLayers.map((layer) => (
                <div className={layer.accent ? 'map-node accent' : 'map-node'} key={layer.label}>
                  <span>{layer.label}</span>
                  <strong>{layer.name}</strong>
                </div>
              ))}
            </div>
          </section>

          <section>
            <span className="mono">04 / The experience</span>
            <h2>Designed in sequences.</h2>
            <div className="case-grid">
              <div className="art-large" style={projectArt(project.coverImage)} />
              <div className="art-large case-art-offset" style={projectArt(project.coverImage)} />
            </div>
          </section>

          <section>
            <span className="mono">05 / The engineering</span>
            <h2>Quietly capable.</h2>
            <p>
              We chose tools that keep the experience fast, maintainable, and ready for what comes next. The result is a
              system that feels considered at the surface and dependable underneath.
            </p>
          </section>

          <section>
            <span className="mono">06 / Outcome</span>
            <h2>Features shipped. Room to grow.</h2>
            <p>
              Every decision created a foundation for the next one: a flexible content model, a clearer editorial
              rhythm, and interfaces that invite people to keep moving.
            </p>
          </section>

          {next && (
            <section className="next-project">
              <span className="mono">Next record / {next.archiveCode}</span>
              <Link href={`/work/${next.slug}`}>
                <h2>
                  {next.title} <ArrowUpRight size={38} aria-hidden="true" />
                </h2>
              </Link>
            </section>
          )}
        </div>
      </main>
      <ArchiveFooter />
    </>
  )
}

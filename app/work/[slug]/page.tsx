import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { CSSProperties, ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { ArchiveFooter, ArchiveNav } from '@/components/public/archive-shell'
import { CaseGallery } from '@/components/public/case-gallery'
import { CaseHeroCover } from '@/components/public/case-hero-cover'
import { ProjectCover } from '@/components/public/project-cover'
import { RevealMask, reveal } from '@/components/public/reveal'
import { accentVars } from '@/lib/color'
import {
  deliveryLabels,
  displayDomain,
  getNextPublishedProject,
  getPublishedProject,
  getPublishedProjects,
  type Project,
} from '@/lib/data'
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
  const { cover, coverWidth, coverHeight } = project.assets
  return pageMetadata({
    title: project.title,
    description: project.oneLiner,
    path: `/work/${project.slug}`,
    image: cover ? { url: cover, width: coverWidth, height: coverHeight, alt: `${project.title}, ${project.sector}` } : undefined,
  })
}

/** Reveal stagger between proof tiles. */
const PROOF_STAGGER_MS = 80

type Section = { key: string; title: string; body: ReactNode }

/** Sections in page order. Empty data hides a section; numbering is applied after, so there are no gaps. */
function buildSections(project: Project): Section[] {
  const sections: Array<Section | null> = [
    project.delivered.length > 0
      ? {
          key: 'delivered',
          title: 'What we delivered',
          body: (
            <div className="case-delivered">
              {project.delivered.map((item) => (
                <div className="case-delivered-item" key={item.label}>
                  <span className="mono case-delivered-label">{item.label}</span>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>
          ),
        }
      : null,
    project.stack.length > 0 || project.howNotes.length > 0
      ? {
          key: 'how',
          title: 'How we built it',
          body: (
            <>
              {project.stack.length > 0 && (
                <ul className="tag-list case-stack" aria-label="Stack">
                  {project.stack.map((item) => (
                    <li className="mono tag-chip" key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
              {project.howNotes.length > 0 && (
                <ol className="case-notes">
                  {project.howNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ol>
              )}
            </>
          ),
        }
      : null,
    project.proof.length > 0
      ? {
          key: 'proof',
          title: 'Proof',
          body: (
            <dl className="case-proof">
              {project.proof.map((item, index) => (
                <div
                  className="case-proof-tile"
                  key={`${item.value}-${item.label}`}
                  {...reveal('up', index * PROOF_STAGGER_MS)}
                >
                  <dt className="mono">{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          ),
        }
      : null,
    project.assets.shots.desktop.length + project.assets.shots.mobile.length > 0
      ? { key: 'gallery', title: 'Gallery', body: <CaseGallery title={project.title} shots={project.assets.shots} /> }
      : null,
    project.delivery === 'live' && project.url
      ? {
          key: 'visit',
          title: 'Visit site',
          body: (
            <a className="btn-link case-visit" href={project.url} target="_blank" rel="noopener noreferrer">
              Visit {displayDomain(project.url)} ↗
            </a>
          ),
        }
      : null,
  ]
  return sections.filter((section): section is Section => section !== null)
}

/** Longest word in the title, so the display type can scale down to keep it on one line. */
const longestWord = (title: string) => Math.max(...title.split(/\s+/).map((word) => word.length))

export default async function CaseStudy({ params }: Props) {
  const { slug } = await params
  const project = getPublishedProject(slug)
  if (!project) notFound()
  const next = getNextPublishedProject(slug)
  const sections = buildSections(project)

  const meta: Array<[string, string]> = [
    ['Client', project.client],
    ['Sector', project.sector],
    ['Period', project.period],
    ['Status', deliveryLabels[project.delivery]],
    ...(project.location ? ([['Location', project.location]] as Array<[string, string]>) : []),
  ]

  return (
    <>
      <ArchiveNav />
      <main id="main" tabIndex={-1} className="page-frame case-study" style={accentVars(project.accent)}>
        <section className="case-hero">
          <span className="mono case-eyebrow">
            <span className="accent-dot" aria-hidden="true" />
            {project.archiveCode} / System record
          </span>
          <h1 style={{ '--title-chars': longestWord(project.title) } as CSSProperties}>{project.title}</h1>
          <p className="case-one-liner">{project.oneLiner}</p>
          <dl className="case-meta">
            {meta.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <CaseHeroCover project={project} />
        </section>

        <div className="case-content">
          {sections.map((section, index) => (
            <section key={section.key} aria-labelledby={`section-${section.key}`} {...reveal('up')}>
              <span className="mono case-eyebrow">{String(index + 1).padStart(2, '0')}</span>
              <h2 id={`section-${section.key}`}>
                <RevealMask>{section.title}</RevealMask>
              </h2>
              {section.body}
            </section>
          ))}

          {next && (
            <section className="next-project" style={accentVars(next.accent)}>
              <span className="mono">Next record / {next.archiveCode}</span>
              <Link href={`/work/${next.slug}`} className="next-project-link">
                <ProjectCover project={next} natural decorative className="next-project-cover" />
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

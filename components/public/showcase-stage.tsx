'use client'

import Link from 'next/link'
import { useRef, useState, type CSSProperties } from 'react'
import type { Project } from '@/lib/data'
import { REDUCED_MOTION, useMediaQuery } from '@/lib/use-media-query'
import { scrollToStickyIndex, useStickyProgress } from '@/lib/use-sticky-progress'
import { ProjectCover } from './project-cover'

/** Stack items shown in the meta line under the cover. */
const STAGE_STACK_ITEMS = 4

const pad = (n: number) => String(n).padStart(2, '0')
const accentStyle = (project: Project) => ({ '--project-accent': project.accent }) as CSSProperties

type Shown = { index: number; prev: number | null }

/**
 * Desktop "Selected work": a pinned two-column stage. Page scroll picks the active record; the list on the
 * left follows it and the cover on the right wipes in from the direction of travel. Needs 2+ projects.
 */
export function ShowcaseStage({ projects, Heading }: { projects: Project[]; Heading: 'h2' | 'h3' }) {
  const count = projects.length
  const section = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const { index } = useStickyProgress(section, stage, count)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)

  // Remember the record we came from, so the wipe knows its direction and the outgoing cover can scale away.
  const [shown, setShown] = useState<Shown>({ index, prev: null })
  if (shown.index !== index) setShown({ index, prev: shown.index })
  const dir = shown.prev === null ? undefined : index > shown.prev ? 'down' : 'up'

  const active = projects[index] ?? projects[0]
  const meta = [active.sector, active.period, active.stack.slice(0, STAGE_STACK_ITEMS).join(' / ')].filter(Boolean)

  return (
    <div ref={section} className="stage" style={{ '--count': count } as CSSProperties}>
      <div ref={stage} className="stage-pin">
        <div className="stage-index">
          <ol className="stage-list">
            {projects.map((project, i) => (
              <li key={project.id}>
                <Link
                  href={`/work/${project.slug}`}
                  className="stage-title"
                  data-active={i === index ? 'true' : 'false'}
                  style={accentStyle(project)}
                  onFocus={() => scrollToStickyIndex(section, stage, i, count, reducedMotion)}
                >
                  <span className="mono stage-code">
                    <span className="accent-dot" aria-hidden="true" />
                    {project.archiveCode}
                  </span>
                  <Heading className="stage-title-text">{project.title}</Heading>
                </Link>
              </li>
            ))}
          </ol>
          <div className="stage-rail mono" aria-hidden="true">
            <span>{pad(index + 1)}</span>
            <span className="stage-rail-bar">
              <span className="stage-rail-fill" />
            </span>
            <span>{pad(count)}</span>
          </div>
        </div>

        <div className="stage-media">
          <Link
            href={`/work/${active.slug}`}
            className="stage-frame"
            data-dir={dir}
            aria-label={`${active.title}, ${active.sector}, ${active.period}`}
          >
            {projects.map((project, i) => (
              <div
                key={project.id}
                className="stage-cover"
                data-state={i === index ? 'active' : i === shown.prev ? 'leaving' : 'idle'}
              >
                <ProjectCover project={project} active={i === index} eager={i === 0} decorative />
              </div>
            ))}
            {/* Remounted per change so the accent edge replays with the wipe. */}
            {dir && <span key={index} className="stage-wash" data-dir={dir} style={accentStyle(active)} aria-hidden="true" />}
          </Link>

          <div className="stage-meta" aria-live="polite">
            <p className="mono stage-meta-line">
              <span className="accent-dot" style={accentStyle(active)} aria-hidden="true" />
              {meta.join(' · ')}
            </p>
            <Link href={`/work/${active.slug}`} className="btn-link stage-cta">
              Open record ↗
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { cx, deliveryLabels, type Project } from '@/lib/data'
import { FINE_POINTER, REDUCED_MOTION, useMediaQuery } from '@/lib/use-media-query'
import { ProjectCover } from './project-cover'

type HeadingLevel = 'h2' | 'h3'

/* ---------- Tuning ---------- */

const PREVIEW_W = 340
const PREVIEW_H = 240
/** Horizontal distance from the pointer to the preview's centre. */
const PREVIEW_OFFSET_X = 170
const PREVIEW_EDGE = 16
const PREVIEW_EASE = 0.18
const SETTLE_PX = 0.1

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const pad = (n: number) => String(n).padStart(2, '0')
const cardLabel = (project: Project) => `${project.title}, ${project.sector}, ${project.period}`
const accentStyle = (project: Project) => ({ '--project-accent': project.accent }) as CSSProperties
/** Stack items shown in the compact reel panel. */
const REEL_STACK_ITEMS = 4

/* ---------- Desktop: rows + cursor preview ---------- */

function DesktopIndex({ projects, Heading }: { projects: Project[]; Heading: HeadingLevel }) {
  const [hovered, setHovered] = useState<string | null>(null)
  // Cover layers mount on the first hover, so the preview's images aren't fetched for visitors who never hover.
  const [armed, setArmed] = useState(false)
  const finePointer = useMediaQuery(FINE_POINTER)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)

  const preview = useRef<HTMLDivElement>(null)
  const target = useRef({ x: 0, y: 0 })
  const current = useRef({ x: 0, y: 0 })
  const placed = useRef(false)
  const frame = useRef(0)
  const ease = useRef(PREVIEW_EASE)

  useEffect(() => {
    // Reduced motion: ease 1 snaps the preview to its target on the next frame.
    ease.current = reducedMotion ? 1 : PREVIEW_EASE
  }, [reducedMotion])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function write() {
    const el = preview.current
    if (el) el.style.transform = `translate3d(${current.current.x}px, ${current.current.y}px, 0)`
  }

  function tick() {
    const pos = current.current
    const goal = target.current
    pos.x += (goal.x - pos.x) * ease.current
    pos.y += (goal.y - pos.y) * ease.current
    if (Math.abs(goal.x - pos.x) < SETTLE_PX && Math.abs(goal.y - pos.y) < SETTLE_PX) {
      pos.x = goal.x
      pos.y = goal.y
      write()
      frame.current = 0
      return
    }
    write()
    frame.current = requestAnimationFrame(tick)
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!finePointer) return
    // Centre the card PREVIEW_OFFSET_X to the right of the pointer; flip left near the viewport edge.
    let centreX = event.clientX + PREVIEW_OFFSET_X
    if (centreX + PREVIEW_W / 2 > window.innerWidth - PREVIEW_EDGE) centreX = event.clientX - PREVIEW_OFFSET_X
    const x = centreX - PREVIEW_W / 2
    const y = clamp(event.clientY - PREVIEW_H / 2, PREVIEW_EDGE, window.innerHeight - PREVIEW_H - PREVIEW_EDGE)
    target.current = { x, y }

    if (!placed.current) {
      // First entry: appear at the pointer instead of flying in from the last (or initial) position.
      placed.current = true
      current.current = { x, y }
      write()
      return
    }
    if (!frame.current) frame.current = requestAnimationFrame(tick)
  }

  function onPointerLeave() {
    placed.current = false
    setHovered(null)
  }

  const active = projects.find((project) => project.id === hovered)

  return (
    <div
      className={cx('index-rows', hovered && 'has-hover')}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {projects.map((project) => (
        <Link
          className={cx('project-row', hovered === project.id && 'is-hovered')}
          key={project.id}
          href={`/work/${project.slug}`}
          style={accentStyle(project)}
          onPointerEnter={(event) => {
            if (event.pointerType === 'touch') return
            setHovered(project.id)
            setArmed(true)
          }}
        >
          <span className="code">
            <span className="accent-dot" aria-hidden="true" />
            {project.archiveCode}
          </span>
          <Heading className="project-row-title">{project.title}</Heading>
          <span className="category">{project.sector}</span>
          <span className="year">{project.period}</span>
        </Link>
      ))}

      {finePointer && (
        <div ref={preview} className="cursor-preview" data-visible={active ? 'true' : 'false'} aria-hidden="true">
          {armed &&
            projects.map((project) => (
              <div key={project.id} className="cursor-preview-art" data-active={project.id === hovered ? 'true' : 'false'}>
                <ProjectCover project={project} active={project.id === hovered} />
              </div>
            ))}
          <span className="mono cursor-preview-label">{active ? `${active.archiveCode} / Open record` : ''}</span>
        </div>
      )}
    </div>
  )
}

/* ---------- Mobile: page-scroll-driven reel ---------- */

function ReelRecord({ project, Heading }: { project: Project; Heading: HeadingLevel }) {
  return (
    <div className="reel-record" style={accentStyle(project)}>
      <span className="mono reel-code">
        <span className="accent-dot" aria-hidden="true" />
        {project.archiveCode}
      </span>
      <Heading className="reel-title">{project.title}</Heading>
      <p className="reel-tagline">{project.oneLiner}</p>
      {project.tags.length > 0 && (
        <ul className="tag-list" aria-label="Tags">
          {project.tags.map((tag) => (
            <li className="mono tag-chip" key={tag}>
              {tag}
            </li>
          ))}
        </ul>
      )}
      <dl className="reel-meta">
        <div>
          <dt>Client</dt>
          <dd>{project.client}</dd>
        </div>
        <div>
          <dt>Period</dt>
          <dd>{project.period}</dd>
        </div>
        {project.stack.length > 0 && (
          <div>
            <dt>Stack</dt>
            <dd>{project.stack.slice(0, REEL_STACK_ITEMS).join(' / ')}</dd>
          </div>
        )}
        <div>
          <dt>Status</dt>
          <dd>{deliveryLabels[project.delivery]}</dd>
        </div>
      </dl>
      <Link href={`/work/${project.slug}`} className="btn-link reel-cta">
        Open record ↗
      </Link>
    </div>
  )
}

function ReelSingle({ project, Heading }: { project: Project; Heading: HeadingLevel }) {
  return (
    <div className="reel reel-single">
      <div className="reel-stage">
        <Link
          href={`/work/${project.slug}`}
          className="reel-card"
          data-active="true"
          aria-label={cardLabel(project)}
        >
          <ProjectCover project={project} active />
        </Link>
        <div className="reel-info">
          <div className="reel-counter mono" aria-hidden="true">
            <span>01</span>
            <span className="reel-bar">
              <span className="reel-bar-fill" />
            </span>
            <span>01</span>
          </div>
          <ReelRecord project={project} Heading={Heading} />
        </div>
      </div>
    </div>
  )
}

function Reel({ projects, Heading }: { projects: Project[]; Heading: HeadingLevel }) {
  const count = projects.length
  const section = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const activeRef = useRef(0)
  const [active, setActive] = useState(0)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)

  /** Section geometry. `stickyTop` is the stage's `top`, so progress runs exactly while the stage is pinned. */
  function measure() {
    const sectionEl = section.current
    const stageEl = stage.current
    if (!sectionEl || !stageEl) return null
    const rect = sectionEl.getBoundingClientRect()
    const stickyTop = parseFloat(getComputedStyle(stageEl).top) || 0
    const travel = rect.height - stageEl.offsetHeight
    return { rect, stickyTop, travel }
  }

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const sectionEl = section.current
      const m = measure()
      // Hidden on desktop (display: none): nothing to drive.
      if (!sectionEl || !m || m.rect.height === 0) return
      const progress = m.travel > 0 ? clamp((m.stickyTop - m.rect.top) / m.travel, 0, 1) : 0
      const position = progress * (count - 1)
      sectionEl.style.setProperty('--reel-pos', position.toFixed(4))
      sectionEl.style.setProperty('--reel-progress', progress.toFixed(4))
      const index = Math.round(position)
      if (index !== activeRef.current) {
        activeRef.current = index
        setActive(index)
      }
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [count])

  function focusCard(index: number) {
    // The track clips its rail; keep it from being scrolled by the browser's focus-into-view.
    if (track.current) track.current.scrollTop = 0
    // Run after the browser's own focus scrolling, then put the page where this card is active.
    requestAnimationFrame(() => {
      const m = measure()
      if (!m) return
      const sectionTop = m.rect.top + window.scrollY - m.stickyTop
      const top = sectionTop + (index / (count - 1)) * m.travel
      window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' })
    })
  }

  const project = projects[active] ?? projects[0]

  return (
    <div ref={section} className="reel" style={{ '--reel-count': count } as CSSProperties}>
      <div ref={stage} className="reel-stage">
        <div ref={track} className="reel-track">
          <div className="reel-rail">
            {projects.map((item, index) => (
              <Link
                key={item.id}
                href={`/work/${item.slug}`}
                className="reel-card"
                data-active={index === active ? 'true' : 'false'}
                aria-label={cardLabel(item)}
                onFocus={() => focusCard(index)}
              >
                <ProjectCover project={item} active={index === active} />
              </Link>
            ))}
          </div>
        </div>
        <div className="reel-info" aria-live="polite">
          <div className="reel-counter mono">
            <span>{pad(active + 1)}</span>
            <span className="reel-bar" aria-hidden="true">
              <span className="reel-bar-fill" />
            </span>
            <span>{pad(count)}</span>
          </div>
          <ReelRecord key={project.id} project={project} Heading={Heading} />
        </div>
      </div>
    </div>
  )
}

/* ---------- Public component ---------- */

export function ProjectIndex({ projects, headingLevel = 'h2' }: { projects: Project[]; headingLevel?: HeadingLevel }) {
  if (projects.length === 0) {
    return <p className="mono project-index-empty">No records in this section yet.</p>
  }

  return (
    <div className="project-index">
      <div className="project-index-desktop">
        <DesktopIndex projects={projects} Heading={headingLevel} />
      </div>
      <div className="project-index-mobile">
        {projects.length === 1 ? (
          <ReelSingle project={projects[0]} Heading={headingLevel} />
        ) : (
          <Reel projects={projects} Heading={headingLevel} />
        )}
      </div>
    </div>
  )
}

'use client'

import { useState, type CSSProperties } from 'react'
import { cx, type Project } from '@/lib/data'
import { FINE_POINTER, REDUCED_MOTION, useMediaQuery } from '@/lib/use-media-query'

type Props = {
  project: Project
  /** Above-the-fold use (case study hero): eager load with high fetch priority. */
  priority?: boolean
  /** Load eagerly without raising fetch priority (the first cover of a stack). */
  eager?: boolean
  /** Set by a parent that tracks the active record (cursor preview, reel). Plays the loop if there is one. */
  active?: boolean
  /** Size the box from the cover's own aspect ratio instead of filling the parent. */
  natural?: boolean
  /** Inside a link that already names the project: hide the cover from assistive tech. */
  decorative?: boolean
  className?: string
}

/**
 * A project's cover: the image (or a designed accent-colour fallback when there is none), a logo chip,
 * an "In build" pill, and an optional muted loop on hover-capable devices. Assets that don't exist in the
 * record are never rendered, so nothing requests a missing file.
 */
export function ProjectCover({ project, priority = false, eager = false, active = false, natural = false, decorative = false, className }: Props) {
  const label = `${project.title}, ${project.sector}`
  const { cover, coverWidth, coverHeight, logoDark, logoLight, loop } = project.assets
  const finePointer = useMediaQuery(FINE_POINTER)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  const [hovered, setHovered] = useState(false)

  const playLoop = Boolean(loop) && Boolean(cover) && finePointer && !reducedMotion && (active || hovered)
  const style = {
    '--project-accent': project.accent,
    ...(natural ? { aspectRatio: cover && coverWidth && coverHeight ? `${coverWidth} / ${coverHeight}` : '16 / 9' } : {}),
  } as CSSProperties

  return (
    <div
      className={cx('project-cover', natural && 'is-natural', !cover && 'is-fallback', className)}
      style={style}
      onPointerEnter={loop ? () => setHovered(true) : undefined}
      onPointerLeave={loop ? () => setHovered(false) : undefined}
    >
      {cover ? (
        <img
          className="project-cover-img"
          src={cover}
          width={coverWidth}
          height={coverHeight}
          alt={decorative ? '' : label}
          loading={priority || eager ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
        />
      ) : (
        <div className="project-cover-fallback" {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}>
          <span className="mono project-cover-code">{project.archiveCode}</span>
          <span className="project-cover-name">{project.client}</span>
        </div>
      )}

      {playLoop && loop && (
        <video className="project-cover-loop" src={loop} muted playsInline autoPlay loop preload="auto" aria-hidden="true" />
      )}

      {logoDark ? (
        <span className="project-cover-logo is-dark">
          <img src={logoDark} alt="" loading="lazy" decoding="async" />
        </span>
      ) : logoLight ? (
        <span className="project-cover-logo is-light">
          <img src={logoLight} alt="" loading="lazy" decoding="async" />
        </span>
      ) : null}

      {project.delivery === 'in-build' && <span className="mono project-cover-pill">In build</span>}
    </div>
  )
}

'use client'

import { useEffect, useRef } from 'react'
import type { Project } from '@/lib/data'
import { useMediaQuery } from '@/lib/use-media-query'
import { ProjectCover } from './project-cover'

/** Desktop only, and never under reduced motion. */
const PARALLAX = '(min-width: 801px) and (prefers-reduced-motion: no-preference)'
const SCALE_FROM = 1.06
const SHIFT_TO = -3 // % of the cover's height

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** The case study hero cover, scroll-linked while it is on screen: scale 1.06 → 1, translateY 0 → -3%. */
export function CaseHeroCover({ project }: { project: Project }) {
  const frame = useRef<HTMLDivElement>(null)
  const motion = useRef<HTMLDivElement>(null)
  const enabled = useMediaQuery(PARALLAX)

  useEffect(() => {
    const frameEl = frame.current
    const el = motion.current
    if (!frameEl || !el || !enabled) return

    let raf = 0
    let inView = false

    const update = () => {
      raf = 0
      // The frame is never transformed, so its rect is the cover's resting place.
      const rect = frameEl.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 as the cover's top enters the viewport, 1 as its bottom leaves the top.
      const p = clamp((vh - rect.top) / (vh + rect.height), 0, 1)
      const scale = SCALE_FROM + (1 - SCALE_FROM) * p
      el.style.transform = `translate3d(0, ${(SHIFT_TO * p).toFixed(3)}%, 0) scale(${scale.toFixed(4)})`
    }
    const schedule = () => {
      if (inView && !raf) raf = requestAnimationFrame(update)
    }

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      schedule()
    })
    io.observe(frameEl)
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(raf)
      el.style.transform = ''
    }
  }, [enabled])

  return (
    <div ref={frame} className="case-cover">
      <div ref={motion} className="case-cover-motion">
        <ProjectCover project={project} priority natural />
      </div>
    </div>
  )
}

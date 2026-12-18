'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

type Ref = RefObject<HTMLElement | null>

/** Section geometry. `stickyTop` is the stage's `top`, so progress runs exactly while the stage is pinned. */
function measure(section: Ref, stage: Ref) {
  const sectionEl = section.current
  const stageEl = stage.current
  if (!sectionEl || !stageEl) return null
  const rect = sectionEl.getBoundingClientRect()
  const stickyTop = parseFloat(getComputedStyle(stageEl).top) || 0
  const travel = rect.height - stageEl.offsetHeight
  return { rect, stickyTop, travel }
}

/**
 * Page-scroll progress through a tall section whose stage is `position: sticky`.
 * Writes `--sticky-pos` (0…count-1) and `--sticky-progress` (0…1) on the section once per frame,
 * and only re-renders when the rounded index changes.
 * `onProgress` (optional) is called from the same frame with the 0…1 progress; with `count = 1` the index never
 * changes, so the hook never re-renders.
 */
export function useStickyProgress(
  section: Ref,
  stage: Ref,
  count: number,
  onProgress?: (progress: number) => void,
): { index: number } {
  const [index, setIndex] = useState(0)
  const indexRef = useRef(0)
  const progressCallback = useRef(onProgress)
  useEffect(() => {
    progressCallback.current = onProgress
  })

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const sectionEl = section.current
      const m = measure(section, stage)
      // Hidden at this breakpoint (display: none): nothing to drive.
      if (!sectionEl || !m || m.rect.height === 0) return
      const progress = m.travel > 0 ? clamp((m.stickyTop - m.rect.top) / m.travel, 0, 1) : 0
      const position = progress * (count - 1)
      sectionEl.style.setProperty('--sticky-pos', position.toFixed(4))
      sectionEl.style.setProperty('--sticky-progress', progress.toFixed(4))
      progressCallback.current?.(progress)
      const next = Math.round(position)
      if (next !== indexRef.current) {
        indexRef.current = next
        setIndex(next)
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
  }, [count, section, stage])

  return { index }
}

/**
 * Scroll the window so record `index` is the active one. Runs on the next frame, after the
 * browser's own focus-into-view scrolling.
 */
export function scrollToStickyIndex(section: Ref, stage: Ref, index: number, count: number, reducedMotion: boolean) {
  requestAnimationFrame(() => {
    const m = measure(section, stage)
    if (!m) return
    const sectionTop = m.rect.top + window.scrollY - m.stickyTop
    const top = sectionTop + (index / (count - 1)) * m.travel
    window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' })
  })
}

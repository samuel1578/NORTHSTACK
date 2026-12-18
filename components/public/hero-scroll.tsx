'use client'

import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { NORTHSTACK_MARK } from '@/components/brand/northstack-mark'
import { FINE_POINTER, REDUCED_MOTION, useMediaQuery } from '@/lib/use-media-query'
import { useStickyProgress } from '@/lib/use-sticky-progress'

/* ---------- Choreography (progress p, 0 → 1) ---------- */

/** N arrives: wrapper scale 0.85 → 1 and opacity 0 → 1. */
const ARRIVE = [0.06, 0.16] as const
/** Outline draws in (stroke-dashoffset 1400 → 0), then the fill fades in. */
const OUTLINE = [0.06, 0.22] as const
const FILL = [0.18, 0.3] as const
/** Zoom through the gap. */
const ZOOM_START = 0.32
const ZOOM_SPAN = 0.64
const ZOOM_SCALE = 90
/** The gap point slides to the centre over the first 1/1.6 of the zoom. */
const CENTRE_RATE = 1.6
/** Hand-off: the N fades out. */
const HANDOFF = [0.96, 1] as const
/** Outline dash: each path has pathLength 1400, so a 1400 dash is the whole outline. */
const DASH = 1400
/** The middle of the gap between the left leg and the diagonal: (40, 125) in the 323 × 394 viewBox. */
const GAP_X = 40 / NORTHSTACK_MARK.width
const GAP_Y = 125 / NORTHSTACK_MARK.height
/** Pointer tilt (fine pointers, before the zoom): max angle, lerp, and how fast it fades as the zoom begins. */
const TILT_DEG = 8
const TILT_EASE = 0.12
const TILT_FADE = 4
const TILT_SETTLE = 0.0005

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const range = (p: number, [from, to]: readonly [number, number]) => clamp01((p - from) / (to - from))

const toPath = (polygon: readonly (readonly [number, number])[]) => `M${polygon.map(([x, y]) => `${x} ${y}`).join('L')}Z`
const PATHS = NORTHSTACK_MARK.polygons.map(toPath)

/**
 * Pins the home hero and plays the scroll sequence: the title clears, the solid N draws in, and the view zooms
 * through the N's diagonal gap into the next section. Every per-frame value is written straight to the DOM.
 */
export function HeroScroll({ children }: { children: ReactNode }) {
  const section = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const outline = useRef<SVGGElement>(null)
  const fill = useRef<SVGGElement>(null)

  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  const finePointer = useMediaQuery(FINE_POINTER)

  const progress = useRef(0)
  /** Stage centre and the gap point, in stage px, measured with the N untransformed. */
  const geometry = useRef({ cx: 0, cy: 0, gx: 0, gy: 0 })
  const tilt = useRef({ target: { x: 0, y: 0 }, current: { x: 0, y: 0 }, frame: 0 })
  const allowTilt = useRef(false)
  const reduced = useRef(false)

  useEffect(() => {
    reduced.current = reducedMotion
    allowTilt.current = finePointer && !reducedMotion
  }, [finePointer, reducedMotion])

  const render = useCallback(() => {
    const el = mark.current
    if (!el || reduced.current) return
    const p = progress.current
    const { cx, cy, gx, gy } = geometry.current

    const z = clamp01((p - ZOOM_START) / ZOOM_SPAN)
    const e = z * z * z
    const m = Math.min(1, z * CENTRE_RATE)
    const arrive = range(p, ARRIVE)
    const scale = (0.85 + 0.15 * arrive) * (1 + e * ZOOM_SCALE)

    // Tilt fades out as the zoom begins. Once it is gone the transform is purely 2D, so the browser keeps
    // re-rasterising the vector at each scale instead of stretching a cached 3D layer.
    const fade = allowTilt.current ? 1 - clamp01(z * TILT_FADE) : 0
    const ry = tilt.current.current.x * TILT_DEG * fade
    const rx = -tilt.current.current.y * TILT_DEG * fade
    const rotate = Math.abs(rx) + Math.abs(ry) > 0.01 ? ` rotateY(${ry.toFixed(3)}deg) rotateX(${rx.toFixed(3)}deg)` : ''

    el.style.transform = `translate(${((cx - gx) * m).toFixed(2)}px, ${((cy - gy) * m).toFixed(2)}px) scale(${scale.toFixed(4)})${rotate}`
    el.style.opacity = (arrive * (1 - range(p, HANDOFF))).toFixed(4)
    outline.current?.style.setProperty('stroke-dashoffset', (DASH * (1 - range(p, OUTLINE))).toFixed(1))
    if (fill.current) fill.current.style.opacity = range(p, FILL).toFixed(4)
  }, [])

  useStickyProgress(section, stage, 1, (p) => {
    progress.current = p
    render()
  })

  /* Measure the gap point whenever the stage resizes (layout boxes: transforms don't affect them). */
  useEffect(() => {
    const stageEl = stage.current
    const el = mark.current
    if (!stageEl || !el) return
    const measure = () => {
      const layer = el.offsetParent as HTMLElement | null
      const left = el.offsetLeft + (layer && layer !== stageEl ? layer.offsetLeft : 0)
      const top = el.offsetTop + (layer && layer !== stageEl ? layer.offsetTop : 0)
      geometry.current = {
        cx: stageEl.clientWidth / 2,
        cy: stageEl.clientHeight / 2,
        gx: left + el.offsetWidth * GAP_X,
        gy: top + el.offsetHeight * GAP_Y,
      }
      render()
    }
    const ro = new ResizeObserver(measure)
    ro.observe(stageEl)
    ro.observe(el)
    return () => ro.disconnect()
  }, [render, reducedMotion])

  /* Pointer tilt: lerp toward the pointer, only before the zoom. */
  useEffect(() => {
    const stageEl = stage.current
    if (!stageEl || !finePointer || reducedMotion) return
    const state = tilt.current

    const tick = () => {
      const { target, current } = state
      current.x += (target.x - current.x) * TILT_EASE
      current.y += (target.y - current.y) * TILT_EASE
      const settled = Math.abs(target.x - current.x) < TILT_SETTLE && Math.abs(target.y - current.y) < TILT_SETTLE
      if (settled) state.current = { ...target }
      render()
      state.frame = settled ? 0 : requestAnimationFrame(tick)
    }
    const start = () => {
      if (!state.frame) state.frame = requestAnimationFrame(tick)
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || progress.current >= ZOOM_START) return
      const rect = stageEl.getBoundingClientRect()
      state.target = {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
      }
      start()
    }
    const onLeave = () => {
      state.target = { x: 0, y: 0 }
      start()
    }
    stageEl.addEventListener('pointermove', onMove)
    stageEl.addEventListener('pointerleave', onLeave)
    return () => {
      stageEl.removeEventListener('pointermove', onMove)
      stageEl.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(state.frame)
      state.frame = 0
      state.target = { x: 0, y: 0 }
      state.current = { x: 0, y: 0 }
    }
  }, [finePointer, reducedMotion, render])

  return (
    <div ref={section} className="hero-pin">
      <div ref={stage} className="hero-stage">
        {children}
        <div className="hero-n-layer" aria-hidden="true">
          {/* No will-change here: a promoted layer is rasterised once and goes soft at 90× scale. */}
          <div ref={mark} className="hero-n">
            <svg viewBox={`0 0 ${NORTHSTACK_MARK.width} ${NORTHSTACK_MARK.height}`} focusable="false">
              <g ref={fill} className="hero-n-fill">
                {PATHS.map((d) => (
                  <path key={d} d={d} />
                ))}
              </g>
              <g ref={outline} className="hero-n-outline">
                {PATHS.map((d) => (
                  <path key={d} d={d} pathLength={DASH} />
                ))}
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}

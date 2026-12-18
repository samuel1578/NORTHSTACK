'use client'

import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { NORTHSTACK_MARK } from '@/components/brand/northstack-mark'
import { FINE_POINTER, REDUCED_MOTION, useMediaQuery } from '@/lib/use-media-query'
import { useStickyProgress } from '@/lib/use-sticky-progress'

/* ---------- Choreography (progress p, 0 → 1) ---------- */

/** N arrives: wrapper scale 0.85 → 1 and opacity 0 → 1. */
const ARRIVE = [0.02, 0.12] as const
/** Outline draws in (stroke-dashoffset 1400 → 0), then the fill fades in. */
const OUTLINE = [0.02, 0.16] as const
const FILL = [0.12, 0.22] as const
/** Zoom through the gap: p 0.24 → 0.96. */
const ZOOM_START = 0.24
const ZOOM_SPAN = 0.72
/** Ease-in power on the log of the scale: a gentle start, then a steady perceived speed, with no slow tail. */
const ZOOM_EASE_POWER = 1.6
/** The gap point slides to the centre over the first 1/1.6 of the zoom. */
const CENTRE_RATE = 1.6
/** Hand-off: the N fades out. */
const HANDOFF = [0.96, 1] as const
/** Outline dash: each path has pathLength 1400, so a 1400 dash is the whole outline. */
const DASH = 1400
const OUTLINE_WIDTH = 2
/** The middle of the gap between the left leg and the diagonal: (40, 125) in the 323 × 394 viewBox. */
const GAP_X = 40 / NORTHSTACK_MARK.width
const GAP_Y = 125 / NORTHSTACK_MARK.height
/**
 * The gap is a parallel band: the diagonal's lower edge (0,0)→(242,394) and the leg's top edge (0,121)→(81,253)
 * have the same slope. Its thickness is the distance between them, less the outline's half-width on each side.
 * The band's normal is (394, −242) / |…|, so the stage measured across the band is W·|nx| + H·|ny|.
 */
const BAND_LEN = Math.hypot(242, 394)
const BAND_NX = 394 / BAND_LEN
const BAND_NY = 242 / BAND_LEN
const GAP_UNITS = (242 * 121) / BAND_LEN - OUTLINE_WIDTH
/** Scroll damping for the hero only: shown += (target − shown) × 0.14. */
const SMOOTHING = 0.14
const SMOOTH_SETTLE = 0.0005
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

  /** Raw scroll progress, and the eased value everything renders from. */
  const target = useRef(0)
  const shown = useRef(0)
  const started = useRef(false)
  /** Stage centre, the gap point (stage px, N untransformed) and the scale at which the gap covers the stage. */
  const geometry = useRef({ cx: 0, cy: 0, gx: 0, gy: 0, endScale: 1 })
  const tilt = useRef({ target: { x: 0, y: 0 }, current: { x: 0, y: 0 } })
  const frame = useRef(0)
  const allowTilt = useRef(false)
  const reduced = useRef(false)

  useEffect(() => {
    reduced.current = reducedMotion
    allowTilt.current = finePointer && !reducedMotion
  }, [finePointer, reducedMotion])

  const render = useCallback(() => {
    const el = mark.current
    const sectionEl = section.current
    if (!el || !sectionEl) return
    const p = shown.current
    // The CSS type-clearing reads the same eased value, so the type and the N stay in step.
    sectionEl.style.setProperty('--sticky-progress', p.toFixed(4))
    if (reduced.current) return
    const { cx, cy, gx, gy, endScale } = geometry.current

    const z = clamp01((p - ZOOM_START) / ZOOM_SPAN)
    const m = Math.min(1, z * CENTRE_RATE)
    const arrive = range(p, ARRIVE)
    const arriveScale = 0.85 + 0.15 * arrive
    const scale = arriveScale * Math.exp(Math.log(endScale) * z ** ZOOM_EASE_POWER)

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

  /** One loop for the eased progress and the tilt. Sleeps when both have settled. */
  const tick = useCallback(() => {
    frame.current = 0
    let moving = false

    const diff = target.current - shown.current
    if (Math.abs(diff) > SMOOTH_SETTLE) {
      shown.current += diff * SMOOTHING
      moving = true
    } else {
      shown.current = target.current
    }

    const t = tilt.current
    const dx = t.target.x - t.current.x
    const dy = t.target.y - t.current.y
    if (Math.abs(dx) > TILT_SETTLE || Math.abs(dy) > TILT_SETTLE) {
      t.current.x += dx * TILT_EASE
      t.current.y += dy * TILT_EASE
      moving = true
    } else {
      t.current = { ...t.target }
    }

    render()
    if (moving) frame.current = requestAnimationFrame(tick)
  }, [render])

  const wake = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(tick)
  }, [tick])

  useStickyProgress(section, stage, 1, (p) => {
    target.current = p
    // First reading (or reduced motion): no easing, so a page restored mid-scroll doesn't animate on load.
    if (!started.current || reduced.current) {
      started.current = true
      shown.current = p
      render()
      return
    }
    // The hook has just written the raw value; put the eased one back straight away, then ease toward it.
    render()
    wake()
  })

  /* Measure the gap point and the fill scale whenever the stage or the N resizes (layout boxes ignore transforms). */
  useEffect(() => {
    const stageEl = stage.current
    const el = mark.current
    if (!stageEl || !el) return
    const measure = () => {
      const layer = el.offsetParent as HTMLElement | null
      const left = el.offsetLeft + (layer && layer !== stageEl ? layer.offsetLeft : 0)
      const top = el.offsetTop + (layer && layer !== stageEl ? layer.offsetTop : 0)
      const stageW = stageEl.clientWidth
      const stageH = stageEl.clientHeight
      const nh = el.offsetHeight
      const unit = nh / NORTHSTACK_MARK.height
      // The scale at which the gap band is exactly as wide as the stage measured across it.
      const across = stageW * BAND_NX + stageH * BAND_NY
      const endScale = unit > 0 ? Math.max(1, across / (GAP_UNITS * unit)) : 1
      geometry.current = {
        cx: stageW / 2,
        cy: stageH / 2,
        gx: left + el.offsetWidth * GAP_X,
        gy: top + nh * GAP_Y,
        endScale,
      }
      render()
    }
    const ro = new ResizeObserver(measure)
    ro.observe(stageEl)
    ro.observe(el)
    return () => ro.disconnect()
  }, [render, reducedMotion])

  /* Pointer tilt: fine pointers, only before the zoom. */
  useEffect(() => {
    const stageEl = stage.current
    if (!stageEl || !finePointer || reducedMotion) return
    const state = tilt.current
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || shown.current >= ZOOM_START) return
      const rect = stageEl.getBoundingClientRect()
      state.target = {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
      }
      wake()
    }
    const onLeave = () => {
      state.target = { x: 0, y: 0 }
      wake()
    }
    stageEl.addEventListener('pointermove', onMove)
    stageEl.addEventListener('pointerleave', onLeave)
    return () => {
      stageEl.removeEventListener('pointermove', onMove)
      stageEl.removeEventListener('pointerleave', onLeave)
      state.target = { x: 0, y: 0 }
      state.current = { x: 0, y: 0 }
    }
  }, [finePointer, reducedMotion, wake])

  /* Reduced motion: no loop; and stop any frame on unmount. */
  useEffect(() => {
    if (reducedMotion) {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      shown.current = target.current
      render()
    }
  }, [reducedMotion, render])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return (
    <div ref={section} className="hero-pin">
      <div ref={stage} className="hero-stage">
        {children}
        <div className="hero-n-layer" aria-hidden="true">
          {/* No will-change here: a promoted layer is rasterised once and goes soft at high scale. */}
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

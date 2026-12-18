'use client'

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { cx } from '@/lib/data'
import { NORTHSTACK_MARK } from './northstack-mark'
import { createRandom, sampleMarkPoints } from './particle-mark-points'

/** Dispatch on `window` to make every ParticleMark scatter slightly and reassemble. */
export const REFORM_EVENT = 'northstack:reform'

export type ParticleMarkHandle = { reform: () => void }

/* ---------- Tuning ---------- */

const SPRING = 0.045
const DAMPING = 0.84
/** Idle "breathing": target offset sin(t × speed + phase) × amplitude, px. */
const DRIFT_SPEED = 0.0009
const DRIFT_AMP = 0.35
/** Pointer push: radius in CSS px, force (1 − d/R)² × PUSH_FORCE. */
const PUSH_RADIUS = 80
const PUSH_FORCE = 6
/** Grid spacing at density 1 (CSS px), point cap, and the share of it used on mobile. */
const SPACING = 7
const MAX_POINTS = 900
const MOBILE_MAX = 800
const MOBILE_SHARE = 0.55
const PADDING = 0.06
const DOT = 2
const BIG_SCALE = 1.5
const BIG_SHARE = 0.08
const MAX_DPR = 2
/** Regenerate points only when the canvas size changes by more than this (CSS px). */
const REGEN_PX = 8
/** Intro: particles start anywhere in the canvas plus this margin on each side. */
const INTRO_MARGIN = 0.15
/** Reform impulse range (px/frame) at a 380px-tall mark; smaller marks get a proportionally smaller kick. */
const REFORM_MIN = 14
const REFORM_MAX = 26
const REFORM_REFERENCE_H = 380
/** Assembled when every particle is this close to its target; asleep (every 3rd frame) below SLEEP_EPS. */
const INTRO_SETTLED = 0.5
const SLEEP_EPS = 0.05
const SLEEP_EVERY = 3
const SEED = 0x4e5354

type Props = {
  className?: string
  /** Point density multiplier (spacing = 7px / density). */
  density?: number
  /** Pointer and touch push. */
  interactive?: boolean
  /**
   * Listen for the pointer on the whole page (<html>) instead of the mark itself, so a mark with
   * pointer-events: none behind other content still parts under a drag (the mobile menu).
   */
  trackWindow?: boolean
  /** Accessible name. Without one the mark is decorative. */
  label?: string
  ref?: Ref<ParticleMarkHandle>
}

/**
 * The N drawn as ~900 particles on a 2D canvas: they assemble on first view, breathe at rest, part around the
 * pointer and spring back. Static under reduced motion.
 */
export function ParticleMark({ className, density = 1, interactive = true, trackWindow = false, label, ref }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const api = useRef<ParticleMarkHandle>({ reform: () => {} })

  useImperativeHandle(ref, () => ({ reform: () => api.current.reform() }), [])

  useEffect(() => {
    const wrapEl = wrap.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!wrapEl || !canvas || !ctx) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const schemeQuery = window.matchMedia('(prefers-color-scheme: dark)')

    /* ---------- State (refs only: nothing here touches React state) ---------- */

    let w = 0
    let h = 0
    let dpr = 1
    let genW = -1
    let genH = -1
    let n = 0
    let px: Float32Array = new Float32Array(0)
    let py: Float32Array = new Float32Array(0)
    let vx: Float32Array = new Float32Array(0)
    let vy: Float32Array = new Float32Array(0)
    let tx: Float32Array = new Float32Array(0)
    let ty: Float32Array = new Float32Array(0)
    let phase: Float32Array = new Float32Array(0)
    let big = new Uint8Array(0)
    let color = ''
    let reduced = motionQuery.matches
    let inView = false
    let visible = !document.hidden
    let running = false
    let raf = 0
    let frame = 0
    let introPlayed = reduced
    let introDone = reduced
    let sleeping = false
    const pointer = { x: 0, y: 0, active: false }

    const readColor = () => {
      color = getComputedStyle(document.documentElement).getPropertyValue('--fg').trim() || getComputedStyle(wrapEl).color
    }

    /* ---------- Points ---------- */

    function scatter() {
      const mx = w * INTRO_MARGIN
      const my = h * INTRO_MARGIN
      for (let i = 0; i < n; i++) {
        px[i] = -mx + Math.random() * (w + mx * 2)
        py[i] = -my + Math.random() * (h + my * 2)
        vx[i] = 0
        vy[i] = 0
      }
    }

    function settle() {
      px.set(tx)
      py.set(ty)
      vx.fill(0)
      vy.fill(0)
    }

    function generate() {
      const cap = Math.round(MAX_POINTS * (window.innerWidth <= MOBILE_MAX ? MOBILE_SHARE : 1))
      const points = sampleMarkPoints({
        width: w,
        height: h,
        mark: NORTHSTACK_MARK,
        padding: PADDING,
        spacing: SPACING / Math.max(0.1, density),
        cap,
        seed: SEED,
      })
      n = points.count
      tx = points.xs
      ty = points.ys
      px = new Float32Array(n)
      py = new Float32Array(n)
      vx = new Float32Array(n)
      vy = new Float32Array(n)
      phase = new Float32Array(n)
      big = new Uint8Array(n)
      const random = createRandom(SEED + 1)
      for (let i = 0; i < n; i++) {
        phase[i] = random() * Math.PI * 2
        big[i] = random() < BIG_SHARE ? 1 : 0
      }
      // Before the intro has played, the start positions don't matter: the intro scatters them.
      settle()
      genW = w
      genH = h
    }

    /* ---------- Draw + physics ---------- */

    function draw() {
      ctx!.clearRect(0, 0, w, h)
      ctx!.fillStyle = color
      for (let i = 0; i < n; i++) {
        const size = big[i] ? DOT * BIG_SCALE : DOT
        // Snap to device pixels so the squares stay crisp.
        const x = Math.round((px[i] - size / 2) * dpr) / dpr
        const y = Math.round((py[i] - size / 2) * dpr) / dpr
        ctx!.fillRect(x, y, size, size)
      }
    }

    /** One physics step. Returns the largest distance from a particle to its drifting target. */
    function step(t: number) {
      const r2 = PUSH_RADIUS * PUSH_RADIUS
      const push = interactive && pointer.active
      let worst = 0
      for (let i = 0; i < n; i++) {
        const drift = Math.sin(t * DRIFT_SPEED + phase[i]) * DRIFT_AMP
        const gx = tx[i] + drift
        const gy = ty[i] + drift
        let ax = (gx - px[i]) * SPRING
        let ay = (gy - py[i]) * SPRING
        if (push) {
          const dx = px[i] - pointer.x
          const dy = py[i] - pointer.y
          const d2 = dx * dx + dy * dy
          if (d2 < r2 && d2 > 0.0001) {
            const d = Math.sqrt(d2)
            const f = (1 - d / PUSH_RADIUS) ** 2 * PUSH_FORCE
            ax += (dx / d) * f
            ay += (dy / d) * f
          }
        }
        vx[i] = (vx[i] + ax) * DAMPING
        vy[i] = (vy[i] + ay) * DAMPING
        px[i] += vx[i]
        py[i] += vy[i]
        const err = Math.max(Math.abs(gx - px[i]), Math.abs(gy - py[i]))
        if (err > worst) worst = err
      }
      return worst
    }

    function tick(t: number) {
      raf = requestAnimationFrame(tick)
      frame++
      // Asleep: the breathing keeps going, at a third of the frame rate.
      if (sleeping && frame % SLEEP_EVERY !== 0) return
      const worst = step(t)
      if (!introDone && worst < INTRO_SETTLED) introDone = true
      if (introDone && !pointer.active && worst < SLEEP_EPS) sleeping = true
      draw()
    }

    /** The loop runs only while on screen, the tab is visible and motion is allowed. */
    function update() {
      const should = inView && visible && !reduced && n > 0
      if (should && !running) {
        if (!introPlayed) {
          introPlayed = true
          scatter()
        }
        running = true
        sleeping = false
        frame = 0
        raf = requestAnimationFrame(tick)
      } else if (!should && running) {
        running = false
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    /** Off the loop (reduced motion, or paused): draw the current state once. */
    function redraw() {
      if (running) return
      if (reduced) settle()
      if (reduced || introPlayed) draw()
    }

    /* ---------- Reform ---------- */

    function reform() {
      if (reduced || n === 0) return
      const kick = Math.min(1, h / REFORM_REFERENCE_H)
      for (let i = 0; i < n; i++) {
        const angle = Math.random() * Math.PI * 2
        const mag = (REFORM_MIN + Math.random() * (REFORM_MAX - REFORM_MIN)) * kick
        vx[i] += Math.cos(angle) * mag
        vy[i] += Math.sin(angle) * mag
      }
      sleeping = false
    }
    api.current.reform = reform
    const onReform = () => reform()

    /* ---------- Observers and listeners ---------- */

    readColor()

    const ro = new ResizeObserver(([entry]) => {
      w = entry.contentRect.width
      h = entry.contentRect.height
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (genW < 0 || Math.abs(w - genW) > REGEN_PX || Math.abs(h - genH) > REGEN_PX) generate()
      sleeping = false
      update()
      redraw()
    })
    ro.observe(wrapEl)

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      update()
    })
    io.observe(canvas)

    const onVisibility = () => {
      visible = !document.hidden
      update()
    }
    document.addEventListener('visibilitychange', onVisibility)

    const onTheme = () => {
      readColor()
      redraw()
    }
    const mo = new MutationObserver(onTheme)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    schemeQuery.addEventListener('change', onTheme)

    const onMotion = () => {
      reduced = motionQuery.matches
      if (reduced) {
        introPlayed = true
        introDone = true
        update()
        settle()
        draw()
      } else {
        update()
      }
    }
    motionQuery.addEventListener('change', onMotion)

    const onPointer = (event: PointerEvent) => {
      if (reduced) return
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active = true
      sleeping = false
    }
    const onPointerEnd = (event: PointerEvent) => {
      // A mouse keeps pushing after a click; a finger stops when it lifts.
      if (event.type === 'pointerup' && event.pointerType === 'mouse') return
      pointer.active = false
    }
    const pointerTarget: HTMLElement = trackWindow ? document.documentElement : wrapEl
    if (interactive) {
      pointerTarget.addEventListener('pointermove', onPointer)
      pointerTarget.addEventListener('pointerdown', onPointer)
      pointerTarget.addEventListener('pointerleave', onPointerEnd)
      pointerTarget.addEventListener('pointercancel', onPointerEnd)
      pointerTarget.addEventListener('pointerup', onPointerEnd)
    }
    window.addEventListener(REFORM_EVENT, onReform)

    return () => {
      cancelAnimationFrame(raf)
      running = false
      ro.disconnect()
      io.disconnect()
      mo.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      schemeQuery.removeEventListener('change', onTheme)
      motionQuery.removeEventListener('change', onMotion)
      pointerTarget.removeEventListener('pointermove', onPointer)
      pointerTarget.removeEventListener('pointerdown', onPointer)
      pointerTarget.removeEventListener('pointerleave', onPointerEnd)
      pointerTarget.removeEventListener('pointercancel', onPointerEnd)
      pointerTarget.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener(REFORM_EVENT, onReform)
      api.current.reform = () => {}
    }
  }, [density, interactive, trackWindow])

  return (
    <div
      ref={wrap}
      className={cx('particle-mark', interactive && 'is-interactive', className)}
      {...(label ? { role: 'img', 'aria-label': label } : {})}
    >
      <canvas ref={canvasRef} className="particle-mark-canvas" aria-hidden="true" />
    </div>
  )
}

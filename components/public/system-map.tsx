'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { cx } from '@/lib/data'
import type { MapEdge, MapNode, SystemMap as SystemMapData } from '@/lib/system-map'
import { FINE_POINTER, REDUCED_MOTION, useMediaQuery } from '@/lib/use-media-query'

/* ---------- Tuning ---------- */

const WIDE = '(min-width: 901px)'
const VIEW_W = 1200
const VIEW_H = 760
const Y_TOP = 60
const Y_BOTTOM = 700
/** Column x and how far its arc bows at the middle (negative bows left). */
const COLUMNS = {
  capability: { x: 240, bow: -30 },
  project: { x: 600, bow: -14 },
  technology: { x: 960, bow: 30 },
} as const
/** Pointer parallax amplitude per layer, in viewBox units. */
const DRIFT = { capability: 6, project: 3, technology: 6 } as const
const DRIFT_EASE = 0.1
const DRIFT_SETTLE = 0.01
/** Draw-in: each project's edges start this much after the previous project's. */
const DRAW_MS = 900
const DRAW_STAGGER_MS = 70
/** Project label: font size, accent dot, and the padding of the plate that masks edges under it. */
const PROJECT_FONT = 22
const DOT_R = 4
const DOT_GAP = 10
const PLATE_PAD = 8
const NODE_GAP = 12

const pad = (n: number) => String(n).padStart(2, '0')
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

type Point = { x: number; y: number }
type Offset = { x: number; y: number }
type Layer = keyof typeof DRIFT

function nodeLabel(node: MapNode) {
  if (node.kind === 'project') return `${node.label}, case study`
  if (node.kind === 'technology') return `${node.label}, used in ${plural(node.count, 'project')}`
  return `${node.label}, in ${plural(node.count, 'project')}`
}

/** Even y between Y_TOP and Y_BOTTOM; x on the column's arc. */
function columnPoints(count: number, layer: Layer): Point[] {
  const { x, bow } = COLUMNS[layer]
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1)
    return { x: x + bow * Math.sin(Math.PI * t), y: count === 1 ? (Y_TOP + Y_BOTTOM) / 2 : Y_TOP + t * (Y_BOTTOM - Y_TOP) }
  })
}

function bezier(from: Point, to: Point) {
  const k = (to.x - from.x) / 2
  return `M${from.x.toFixed(1)} ${from.y.toFixed(1)} C${(from.x + k).toFixed(1)} ${from.y.toFixed(1)} ${(to.x - k).toFixed(1)} ${to.y.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`
}

/** Neighbours of every node, for the highlight. */
function adjacency(edges: MapEdge[]) {
  const map = new Map<string, Set<string>>()
  for (const edge of edges) {
    if (!map.has(edge.source)) map.set(edge.source, new Set())
    if (!map.has(edge.target)) map.set(edge.target, new Set())
    map.get(edge.source)!.add(edge.target)
    map.get(edge.target)!.add(edge.source)
  }
  return map
}

/* ---------- Desktop: constellation ---------- */

function Constellation({ map }: { map: SystemMapData }) {
  const router = useRouter()
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  const finePointer = useMediaQuery(FINE_POINTER)
  const [active, setActive] = useState<string | null>(null)
  const [draw, setDraw] = useState<'pending' | 'run' | 'done'>('pending')
  // Project label widths: estimated first, then measured from the rendered text.
  const [widths, setWidths] = useState(() => map.projects.map((node) => node.label.length * PROJECT_FONT * 0.52))

  const svg = useRef<SVGSVGElement>(null)
  const texts = useRef<(SVGTextElement | null)[]>([])
  const layers = useRef<Record<Layer, SVGGElement | null>>({ capability: null, project: null, technology: null })
  const paths = useRef<Map<string, SVGPathElement>>(new Map())
  const drift = useRef({ target: { x: 0, y: 0 }, current: { x: 0, y: 0 }, frame: 0 })

  const neighbours = useMemo(() => adjacency(map.edges), [map.edges])
  const byId = useMemo(() => new Map(map.nodes.map((node) => [node.id, node])), [map.nodes])

  /* Layout */
  const points = useMemo(() => {
    const result = new Map<string, Point>()
    const place = (nodes: MapNode[], layer: Layer) =>
      columnPoints(nodes.length, layer).forEach((point, i) => result.set(nodes[i].id, point))
    place(map.capabilities, 'capability')
    place(map.projects, 'project')
    place(map.technologies, 'technology')
    return result
  }, [map])

  const plates = useMemo(
    () =>
      new Map(
        map.projects.map((node, i) => {
          const p = points.get(node.id)!
          const inner = DOT_R * 2 + DOT_GAP + widths[i]
          const left = p.x - inner / 2
          return [node.id, { left, inner, plateLeft: left - PLATE_PAD, plateRight: left + inner + PLATE_PAD }]
        }),
      ),
    [map.projects, points, widths],
  )

  /** Edge path with each end shifted by its layer's parallax offset. */
  function edgePath(edge: MapEdge, offsets?: Record<Layer, Offset>) {
    const project = points.get(edge.source)!
    const plate = plates.get(edge.source)!
    const target = byId.get(edge.target)!
    const end = points.get(edge.target)!
    const layer: Layer = target.kind === 'capability' ? 'capability' : 'technology'
    const po = offsets?.project ?? { x: 0, y: 0 }
    const to = offsets?.[layer] ?? { x: 0, y: 0 }
    const from =
      layer === 'capability'
        ? { x: plate.plateLeft + po.x, y: project.y + po.y }
        : { x: plate.plateRight + po.x, y: project.y + po.y }
    const tip =
      layer === 'capability' ? { x: end.x + NODE_GAP / 2 + to.x, y: end.y + to.y } : { x: end.x - NODE_GAP / 2 + to.x, y: end.y + to.y }
    return layer === 'capability' ? bezier(tip, from) : bezier(from, tip)
  }

  /* Measure project labels once fonts are in. */
  useLayoutEffect(() => {
    let cancelled = false
    const measure = () => {
      if (cancelled) return
      const next = map.projects.map((node, i) => texts.current[i]?.getComputedTextLength() || widths[i])
      if (next.some((w, i) => Math.abs(w - widths[i]) > 0.5)) setWidths(next)
    }
    measure()
    document.fonts?.ready.then(measure)
    return () => {
      cancelled = true
    }
    // Measure on mount and when the font set settles; `widths` is the fallback, not a trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map.projects])

  /* Draw-in, once, when the map first enters the viewport. */
  useEffect(() => {
    if (draw !== 'pending') return
    if (reducedMotion) {
      setDraw('done')
      return
    }
    const el = svg.current
    if (!el) return
    let timer = 0
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        setDraw('run')
        timer = window.setTimeout(() => setDraw('done'), DRAW_MS + DRAW_STAGGER_MS * map.projects.length + 100)
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(timer)
    }
  }, [draw, reducedMotion, map.projects.length])

  /* Parallax: lerp toward the pointer, then write layer transforms and edge paths directly. */
  const parallax = finePointer && !reducedMotion

  function applyDrift() {
    const { current } = drift.current
    const offsets = {} as Record<Layer, Offset>
    for (const layer of Object.keys(DRIFT) as Layer[]) {
      offsets[layer] = { x: current.x * DRIFT[layer], y: current.y * DRIFT[layer] }
      layers.current[layer]?.setAttribute('transform', `translate(${offsets[layer].x.toFixed(2)} ${offsets[layer].y.toFixed(2)})`)
    }
    for (const edge of map.edges) paths.current.get(edge.id)?.setAttribute('d', edgePath(edge, offsets))
  }

  function tick() {
    const state = drift.current
    state.current.x += (state.target.x - state.current.x) * DRIFT_EASE
    state.current.y += (state.target.y - state.current.y) * DRIFT_EASE
    const settled =
      Math.abs(state.target.x - state.current.x) < DRIFT_SETTLE && Math.abs(state.target.y - state.current.y) < DRIFT_SETTLE
    if (settled) state.current = { ...state.target }
    applyDrift()
    state.frame = settled ? 0 : requestAnimationFrame(tick)
  }

  function startDrift() {
    if (!drift.current.frame) drift.current.frame = requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelAnimationFrame(drift.current.frame), [])

  useEffect(() => {
    // Parallax switched off (pointer or motion preference changed): settle everything back in place.
    if (parallax) return
    cancelAnimationFrame(drift.current.frame)
    drift.current = { target: { x: 0, y: 0 }, current: { x: 0, y: 0 }, frame: 0 }
    applyDrift()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parallax])

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!parallax || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    drift.current.target = {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
    }
    startDrift()
  }

  function onPointerLeave() {
    setActive(null)
    if (!parallax) return
    drift.current.target = { x: 0, y: 0 }
    startDrift()
  }

  function onKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === 'Escape') setActive(null)
  }

  function onBlur(event: FocusEvent<SVGSVGElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActive(null)
  }

  /** SVG <a> gets a full page load by default; keep it a client-side navigation. */
  function navigate(event: MouseEvent<Element>, href: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    router.push(href)
  }

  /* Highlight */
  const activeNode = active ? byId.get(active) : undefined
  const lit = active ? new Set([active, ...(neighbours.get(active) ?? [])]) : null
  const litColor = activeNode?.kind === 'project' ? activeNode.accent : undefined
  const nodeState = (id: string) => (lit ? (lit.has(id) ? 'lit' : 'dim') : undefined)
  const edgeState = (edge: MapEdge) => (active ? (edge.source === active || edge.target === active ? 'lit' : 'dim') : undefined)
  const projectIndex = new Map(map.projects.map((node, i) => [node.id, i]))

  function nodeLink(node: MapNode, children: ReactNode) {
    return (
      <a
        key={node.id}
        href={node.href}
        className={cx('smap-node', `is-${node.kind}`)}
        data-state={nodeState(node.id)}
        aria-label={nodeLabel(node)}
        onPointerEnter={() => setActive(node.id)}
        onFocus={() => setActive(node.id)}
        onClick={(event) => navigate(event, node.href)}
      >
        {children}
      </a>
    )
  }

  return (
    <svg
      ref={svg}
      className="smap-svg"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      data-draw={draw}
      data-active={active ? 'true' : undefined}
      style={litColor ? ({ '--edge-lit': litColor } as CSSProperties) : undefined}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      role="group"
      aria-label="System map: projects, the capabilities they deliver and the technologies they use"
    >
      <g className="smap-edges" aria-hidden="true">
        {map.edges.map((edge) => (
          <path
            key={edge.id}
            ref={(el) => {
              if (el) paths.current.set(edge.id, el)
              else paths.current.delete(edge.id)
            }}
            className="smap-edge"
            d={edgePath(edge)}
            pathLength={1}
            data-state={edgeState(edge)}
            style={{ '--draw-delay': `${(projectIndex.get(edge.source) ?? 0) * DRAW_STAGGER_MS}ms` } as CSSProperties}
          />
        ))}
      </g>

      <g ref={(el) => void (layers.current.capability = el)}>
        {map.capabilities.map((node) => {
          const p = points.get(node.id)!
          return nodeLink(
            node,
            <>
              <circle className="smap-pin" cx={p.x} cy={p.y} r={3} />
              <text className="smap-label is-mono" x={p.x - NODE_GAP} y={p.y} textAnchor="end" dominantBaseline="central">
                {node.label} · {node.count}
              </text>
            </>,
          )
        })}
      </g>

      <g ref={(el) => void (layers.current.project = el)}>
        {map.projects.map((node, i) => {
          const p = points.get(node.id)!
          const plate = plates.get(node.id)!
          return nodeLink(
            node,
            <>
              <rect
                className="smap-plate"
                x={plate.plateLeft}
                y={p.y - PROJECT_FONT * 0.75}
                width={plate.plateRight - plate.plateLeft}
                height={PROJECT_FONT * 1.5}
              />
              <circle cx={plate.left + DOT_R} cy={p.y} r={DOT_R} style={{ fill: node.accent }} />
              <text
                ref={(el) => void (texts.current[i] = el)}
                className="smap-label is-project"
                x={plate.left + DOT_R * 2 + DOT_GAP}
                y={p.y}
                dominantBaseline="central"
              >
                {node.label}
              </text>
            </>,
          )
        })}
      </g>

      <g ref={(el) => void (layers.current.technology = el)}>
        {map.technologies.map((node) => {
          const p = points.get(node.id)!
          return nodeLink(
            node,
            <>
              <circle className="smap-pin" cx={p.x} cy={p.y} r={3} />
              <text className="smap-label is-mono" x={p.x + NODE_GAP} y={p.y} dominantBaseline="central">
                {node.label} · {node.count}
              </text>
            </>,
          )
        })}
      </g>
    </svg>
  )
}

/* ---------- Mobile: tap-to-trace ---------- */

function TraceList({ map }: { map: SystemMapData }) {
  const [selected, setSelected] = useState<string | null>(null)
  const chips = [...map.capabilities, ...map.technologies]
  const byId = useMemo(() => new Map(map.nodes.map((node) => [node.id, node])), [map.nodes])
  const links = useMemo(() => {
    const result = new Map<string, Set<string>>()
    for (const edge of map.edges) {
      if (!result.has(edge.source)) result.set(edge.source, new Set())
      result.get(edge.source)!.add(edge.target)
    }
    return result
  }, [map.edges])

  const selectedNode = selected ? byId.get(selected) : undefined
  const rows = selected ? map.projects.filter((node) => links.get(node.id)?.has(selected)) : map.projects

  return (
    <div className="smap-trace">
      <div className="smap-chips" role="group" aria-label="Trace a capability or technology">
        {chips.map((node) => (
          <button
            type="button"
            key={node.id}
            className={cx('mono smap-chip', node.kind === 'technology' && 'is-tech')}
            aria-pressed={selected === node.id}
            onClick={() => setSelected((current) => (current === node.id ? null : node.id))}
          >
            {node.label} · {node.count}
          </button>
        ))}
      </div>

      <p className="mono smap-trace-status" aria-live="polite">
        {selectedNode ? `${selectedNode.label} / ${pad(rows.length)} ${rows.length === 1 ? 'record' : 'records'}` : `All records / ${pad(rows.length)}`}
      </p>

      <ul className="smap-rows">
        {rows.map((node) => {
          const caps = map.capabilities.filter((cap) => links.get(node.id)?.has(cap.id))
          return (
            <li key={node.id}>
              <Link href={node.href} className="smap-row" style={{ '--project-accent': node.accent } as CSSProperties}>
                <span className="smap-row-title">
                  <span className="accent-dot" aria-hidden="true" />
                  {node.label}
                </span>
                <span className="smap-row-caps">
                  {caps.map((cap) => (
                    <span key={cap.id} className={cx('mono smap-row-cap', cap.id === selected && 'is-selected')}>
                      {cap.label}
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>

      {selectedNode && (
        <Link href={selectedNode.href} className="btn-link smap-archive-link">
          View in archive ↗
        </Link>
      )}
    </div>
  )
}

/* ---------- Public component ---------- */

/**
 * Home "System map". Server-renders the tap-to-trace list; wide screens swap to the SVG constellation on mount.
 * Only one layout is ever in the DOM.
 */
export function SystemMap({ map }: { map: SystemMapData }) {
  const wide = useMediaQuery(WIDE)
  return wide ? <Constellation map={map} /> : <TraceList map={map} />
}

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  useCallback,
  useEffect,
  useId,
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
import { cx, deliveryLabels } from '@/lib/data'
import { capabilityLabels, type Capability, type Project } from '@/lib/projects'
import { technologyCopyKey, type MapEdge, type MapNode, type SystemMap as SystemMapData, type TechnologyId } from '@/lib/system-map'
import { capabilityCopy, technologyCopy } from '@/lib/system-map-copy'
import {
  DOT_R,
  MONO_FONT,
  PIN_GAP,
  PIN_R,
  PROJECT_FONT,
  VIEW_H,
  VIEW_W,
  computeLayout,
  edgePath,
  monoText,
  monoWidth,
  type Layer,
  type Offsets,
} from '@/lib/system-map-layout'
import { FINE_POINTER, REDUCED_MOTION, useMediaQuery } from '@/lib/use-media-query'
import { useStickyProgress } from '@/lib/use-sticky-progress'
import { SectionLabel } from './section-label'

/** What the map needs to know about each project beyond its node. */
export type MapProject = Pick<Project, 'slug' | 'title' | 'archiveCode' | 'delivery' | 'oneLiner' | 'stack' | 'capabilities'>

/* ---------- Tuning ---------- */

const WIDE = '(min-width: 901px)'
/** Pointer parallax amplitude per layer, in viewBox units. */
const DRIFT: Record<Layer, number> = { capability: 6, project: 3, technology: 6 }
const DRIFT_EASE = 0.1
const DRIFT_SETTLE = 0.01
/** Draw-in: each project's edges start this much after the previous project's. */
const DRAW_MS = 900
const DRAW_STAGGER_MS = 70
/** Explanation card: delay before it first appears, and before it hides after the pointer leaves all nodes. */
const CARD_SHOW_MS = 120
const CARD_HIDE_MS = 150
/** Card gap from the drawing, distance from the container edges, and its width range (px). */
const CARD_GAP = 16
const CARD_EDGE = 12
const CARD_MIN_W = 240
const CARD_MAX_W = 320
const CARD_STACK_ITEMS = 4
const CARD_TITLES = 2

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
/** "a", "a and b", "a, b and c" */
const listOf = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)

function nodeLabel(node: MapNode) {
  if (node.kind === 'project') return `${node.label}, case study`
  if (node.kind === 'technology') return `${node.label}, used in ${plural(node.count, 'project')}`
  return `${node.label}, in ${plural(node.count, 'project')}`
}

/* ---------- Explanation copy ---------- */

type Explanation = { eyebrow: string; title: string; body: string; footer: string; hint: string; accent?: string }

/** `linked` is the node's connected projects, in map order. */
function explain(node: MapNode, projects: Map<string, MapProject>, linked: MapNode[]): Explanation {
  if (node.kind === 'project') {
    const project = projects.get(node.key)
    const built = project ? listOf(project.capabilities.map((cap) => capabilityLabels[cap])) : ''
    return {
      eyebrow: project ? `Project · ${project.archiveCode} · ${deliveryLabels[project.delivery]}` : 'Project',
      title: node.label,
      body: project ? `${project.oneLiner} What we built: ${built}.` : '',
      footer: project ? project.stack.slice(0, CARD_STACK_ITEMS).join(' / ') : '',
      hint: 'Click to open ↗',
      accent: node.accent,
    }
  }
  const titles = linked.map((item) => item.label)
  const more = titles.length - CARD_TITLES
  const body =
    node.kind === 'capability' ? capabilityCopy[node.key as Capability] : technologyCopy[technologyCopyKey(node.key as TechnologyId)]
  return {
    eyebrow: `${node.kind === 'capability' ? 'Capability' : 'Technology'} · Used in ${plural(node.count, 'project')}`,
    title: node.label,
    body: body ?? '',
    footer: `Projects: ${titles.slice(0, CARD_TITLES).join(', ')}${more > 0 ? ` +${more}` : ''}`,
    hint: 'Click to filter the archive ↗',
  }
}

/** Neighbours of every node. */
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

function Constellation({ map, projects }: { map: SystemMapData; projects: Map<string, MapProject> }) {
  const router = useRouter()
  const cardId = useId()
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  const finePointer = useMediaQuery(FINE_POINTER)

  /** Highlighted node: follows the pointer or focus straight away. */
  const [active, setActive] = useState<string | null>(null)
  /** The card's node (kept while it fades out) and whether it is open. */
  const [cardNode, setCardNode] = useState<string | null>(null)
  const [cardOpen, setCardOpen] = useState(false)
  const [explored, setExplored] = useState(false)
  const [draw, setDraw] = useState<'pending' | 'run' | 'done'>('pending')
  // Project title widths: estimated first, then measured from the rendered text once fonts are in.
  const [widths, setWidths] = useState(() => map.projects.map((node) => node.label.length * PROJECT_FONT * 0.55))

  const stage = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const texts = useRef<(SVGTextElement | null)[]>([])
  const layers = useRef<Record<Layer, SVGGElement | null>>({ capability: null, project: null, technology: null })
  const paths = useRef<Map<string, SVGPathElement>>(new Map())
  const drift = useRef({ target: { x: 0, y: 0 }, current: { x: 0, y: 0 }, frame: 0 })
  const timers = useRef({ show: 0, hide: 0 })

  const neighbours = useMemo(() => adjacency(map.edges), [map.edges])
  const byId = useMemo(() => new Map(map.nodes.map((node) => [node.id, node])), [map.nodes])
  const layout = useMemo(() => computeLayout(map, widths), [map, widths])
  const layoutRef = useRef(layout)
  useLayoutEffect(() => {
    layoutRef.current = layout
  }, [layout])

  /* Measure project titles: on mount and once the web fonts have loaded. */
  useLayoutEffect(() => {
    let cancelled = false
    const measure = () => {
      if (cancelled) return
      setWidths((current) => {
        const next = map.projects.map((_, i) => texts.current[i]?.getComputedTextLength() || current[i])
        return next.some((w, i) => Math.abs(w - current[i]) > 0.5) ? next : current
      })
    }
    measure()
    document.fonts?.ready.then(measure)
    return () => {
      cancelled = true
    }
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

  /* ---------- Parallax: lerp toward the pointer, then write layer transforms and edge paths directly ---------- */

  const parallax = finePointer && !reducedMotion

  const applyDrift = useCallback(() => {
    const { current } = drift.current
    const offsets = {} as Offsets
    for (const layer of Object.keys(DRIFT) as Layer[]) {
      offsets[layer] = { x: current.x * DRIFT[layer], y: current.y * DRIFT[layer] }
      layers.current[layer]?.setAttribute('transform', `translate(${offsets[layer].x.toFixed(2)} ${offsets[layer].y.toFixed(2)})`)
    }
    for (const edge of map.edges) paths.current.get(edge.id)?.setAttribute('d', edgePath(edge, layoutRef.current, offsets))
  }, [map.edges])

  const frameRef = useRef<() => void>(() => {})
  useLayoutEffect(() => {
    frameRef.current = () => {
      const state = drift.current
      state.current.x += (state.target.x - state.current.x) * DRIFT_EASE
      state.current.y += (state.target.y - state.current.y) * DRIFT_EASE
      const settled =
        Math.abs(state.target.x - state.current.x) < DRIFT_SETTLE && Math.abs(state.target.y - state.current.y) < DRIFT_SETTLE
      if (settled) state.current = { ...state.target }
      applyDrift()
      state.frame = settled ? 0 : requestAnimationFrame(() => frameRef.current())
    }
  }, [applyDrift])

  function startDrift() {
    if (!drift.current.frame) drift.current.frame = requestAnimationFrame(() => frameRef.current())
  }

  useEffect(() => {
    const state = drift.current
    const t = timers.current
    return () => {
      cancelAnimationFrame(state.frame)
      window.clearTimeout(t.show)
      window.clearTimeout(t.hide)
    }
  }, [])

  // React rewrites edge paths when title widths are measured: re-apply any current drift on top.
  useLayoutEffect(() => {
    if (drift.current.current.x || drift.current.current.y) applyDrift()
  }, [layout, applyDrift])

  useEffect(() => {
    // Parallax switched off (pointer or motion preference changed): settle everything back in place.
    if (parallax) return
    cancelAnimationFrame(drift.current.frame)
    drift.current = { target: { x: 0, y: 0 }, current: { x: 0, y: 0 }, frame: 0 }
    applyDrift()
  }, [parallax, applyDrift])

  /* ---------- Highlight + card timing ---------- */

  function enter(id: string) {
    const t = timers.current
    window.clearTimeout(t.hide)
    window.clearTimeout(t.show)
    setActive(id)
    setExplored(true)
    if (cardOpen) {
      // Node to node: swap the content straight away.
      setCardNode(id)
      return
    }
    t.show = window.setTimeout(() => {
      setCardNode(id)
      setCardOpen(true)
    }, CARD_SHOW_MS)
  }

  function leave() {
    const t = timers.current
    window.clearTimeout(t.show)
    window.clearTimeout(t.hide)
    t.hide = window.setTimeout(() => {
      setActive(null)
      setCardOpen(false)
    }, CARD_HIDE_MS)
  }

  function clearNow() {
    const t = timers.current
    window.clearTimeout(t.show)
    window.clearTimeout(t.hide)
    setActive(null)
    setCardOpen(false)
  }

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
    if (!parallax) return
    drift.current.target = { x: 0, y: 0 }
    startDrift()
  }

  function onKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === 'Escape') clearNow()
  }

  function onBlur(event: FocusEvent<SVGSVGElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) clearNow()
  }

  /** SVG <a> gets a full page load by default; keep it a client-side navigation. */
  function navigate(event: MouseEvent<Element>, href: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    router.push(href)
  }

  /* ---------- Card position: in the free space beside the map, never over the drawing ---------- */

  const placeCard = useCallback(() => {
    const stageEl = stage.current
    const svgEl = svg.current
    const cardEl = card.current
    const node = cardNode ? byId.get(cardNode) : undefined
    const capLayer = layers.current.capability
    const techLayer = layers.current.technology
    if (!stageEl || !svgEl || !cardEl || !node || !capLayer || !techLayer) return
    const ctm = svgEl.getScreenCTM()
    if (!ctm) return
    const stageRect = stageEl.getBoundingClientRect()
    const toStage = (x: number, y: number) => {
      const p = new DOMPoint(x, y).matrixTransform(ctm)
      return { x: p.x - stageRect.left, y: p.y - stageRect.top }
    }
    const stageW = stageEl.clientWidth

    // Free space between the stage edges and the outermost drawn labels.
    const capBox = capLayer.getBBox()
    const techBox = techLayer.getBBox()
    const freeLeft = toStage(capBox.x, 0).x - CARD_GAP - CARD_EDGE
    const freeRight = stageW - toStage(techBox.x + techBox.width, 0).x - CARD_GAP - CARD_EDGE
    const fits = (free: number) => free >= CARD_MIN_W

    // Capabilities open on the far left, technologies on the far right, projects on the roomier side.
    // If that side is too narrow, use the other side when it fits; otherwise lay the card over the column on
    // the far side, which is always dimmed while a capability or technology is highlighted.
    const preferred: 'left' | 'right' =
      node.kind === 'capability' ? 'left' : node.kind === 'technology' ? 'right' : freeLeft > freeRight ? 'left' : 'right'
    const other = preferred === 'left' ? 'right' : 'left'
    const freeOf = (side: 'left' | 'right') => (side === 'left' ? freeLeft : freeRight)
    const side = fits(freeOf(preferred))
      ? preferred
      : fits(freeOf(other))
        ? other
        : node.kind === 'project'
          ? preferred
          : other

    const w = Math.round(Math.max(CARD_MIN_W, Math.min(CARD_MAX_W, freeOf(side), stageW - CARD_EDGE * 2)))
    cardEl.style.width = `${w}px`
    const h = cardEl.offsetHeight

    // Vertically centred on its node.
    const { points, boxes } = layoutRef.current
    const y = node.kind === 'project' ? boxes.get(node.id)!.y : points.get(node.id)!.y
    const anchorY = toStage(0, y).y
    const left = side === 'left' ? CARD_EDGE : stageW - w - CARD_EDGE
    const maxTop = stageEl.clientHeight - h - CARD_EDGE
    cardEl.style.left = `${Math.round(left)}px`
    cardEl.style.top = `${Math.round(Math.max(CARD_EDGE, Math.min(maxTop, anchorY - h / 2)))}px`
  }, [cardNode, byId])

  useLayoutEffect(() => {
    placeCard()
  }, [placeCard, layout])

  useEffect(() => {
    window.addEventListener('resize', placeCard)
    return () => window.removeEventListener('resize', placeCard)
  }, [placeCard])

  /* ---------- Render ---------- */

  const activeNode = active ? byId.get(active) : undefined
  const lit = active ? new Set([active, ...(neighbours.get(active) ?? [])]) : null
  const litColor = activeNode?.kind === 'project' ? activeNode.accent : undefined
  const nodeState = (id: string) => (lit ? (id === active ? 'active' : lit.has(id) ? 'lit' : 'dim') : undefined)
  const edgeState = (edge: MapEdge) => (active ? (edge.source === active || edge.target === active ? 'lit' : 'dim') : undefined)
  const projectIndex = new Map(map.projects.map((node, i) => [node.id, i]))

  const shown = cardNode ? byId.get(cardNode) : undefined
  const explanation = shown
    ? explain(
        shown,
        projects,
        map.projects.filter((item) => neighbours.get(shown.id)?.has(item.id)),
      )
    : null

  function nodeLink(node: MapNode, children: ReactNode) {
    return (
      <a
        key={node.id}
        href={node.href}
        className={cx('smap-node', `is-${node.kind}`)}
        data-state={nodeState(node.id)}
        aria-label={nodeLabel(node)}
        aria-describedby={cardOpen && cardNode === node.id ? cardId : undefined}
        onPointerEnter={() => enter(node.id)}
        onPointerLeave={leave}
        onFocus={() => enter(node.id)}
        onClick={(event) => navigate(event, node.href)}
      >
        {children}
      </a>
    )
  }

  /** Hit-area height for the mono labels, so the gaps between letters still count as hovering. */
  const monoHit = MONO_FONT * 1.8

  return (
    <div className="smap-desktop">
      <div ref={stage} className="smap-stage">
        <svg
          ref={svg}
          className="smap-svg"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="xMidYMid meet"
          data-draw={draw}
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
                d={edgePath(edge, layout)}
                pathLength={1}
                data-state={edgeState(edge)}
                style={{ '--draw-delay': `${(projectIndex.get(edge.source) ?? 0) * DRAW_STAGGER_MS}ms` } as CSSProperties}
              />
            ))}
          </g>

          <g ref={(el) => void (layers.current.capability = el)}>
            {map.capabilities.map((node) => {
              const p = layout.points.get(node.id)!
              const text = monoText(node)
              const width = monoWidth(text)
              return nodeLink(
                node,
                <>
                  <rect
                    className="smap-hit"
                    x={p.x - PIN_GAP - width - 4}
                    y={p.y - monoHit / 2}
                    width={width + PIN_GAP + PIN_R + 8}
                    height={monoHit}
                  />
                  <circle className="smap-pin" cx={p.x} cy={p.y} r={PIN_R} />
                  <text className="smap-label is-mono" x={p.x - PIN_GAP} y={p.y} textAnchor="end" dominantBaseline="central">
                    {text}
                  </text>
                </>,
              )
            })}
          </g>

          <g ref={(el) => void (layers.current.project = el)}>
            {map.projects.map((node, i) => {
              const box = layout.boxes.get(node.id)!
              return nodeLink(
                node,
                <>
                  <rect
                    className="smap-hit"
                    x={box.left - 4}
                    y={box.y - PROJECT_FONT * 0.75}
                    width={box.right - box.left + 8}
                    height={PROJECT_FONT * 1.5}
                  />
                  <circle className="smap-dot" cx={box.dotX} cy={box.y} r={DOT_R} style={{ fill: node.accent }} />
                  <text
                    ref={(el) => void (texts.current[i] = el)}
                    className="smap-label is-project"
                    x={box.textX}
                    y={box.y}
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
              const p = layout.points.get(node.id)!
              const text = monoText(node)
              const width = monoWidth(text)
              return nodeLink(
                node,
                <>
                  <rect
                    className="smap-hit"
                    x={p.x - PIN_R - 4}
                    y={p.y - monoHit / 2}
                    width={width + PIN_GAP + PIN_R + 8}
                    height={monoHit}
                  />
                  <circle className="smap-pin" cx={p.x} cy={p.y} r={PIN_R} />
                  <text className="smap-label is-mono" x={p.x + PIN_GAP} y={p.y} dominantBaseline="central">
                    {text}
                  </text>
                </>,
              )
            })}
          </g>
        </svg>

        <div
          ref={card}
          id={cardId}
          role="tooltip"
          className="smap-card"
          data-open={cardOpen ? 'true' : 'false'}
          aria-hidden={!cardOpen}
          style={explanation?.accent ? ({ '--card-accent': explanation.accent } as CSSProperties) : undefined}
        >
          {explanation && (
            <>
              <p className="mono smap-card-eyebrow">{explanation.eyebrow}</p>
              <p className="smap-card-title">{explanation.title}</p>
              <p className="smap-card-body">{explanation.body}</p>
              {explanation.footer && <p className="mono smap-card-footer">{explanation.footer}</p>}
              <p className="mono smap-card-hint">{explanation.hint}</p>
            </>
          )}
        </div>
      </div>

      <p className="mono smap-hint" data-hidden={explored ? 'true' : undefined} aria-hidden={explored}>
        Hover any point to see what it means · Click to explore
      </p>
    </div>
  )
}

/* ---------- Mobile: vertical constellation ---------- */

/** Draw-in: 700ms per edge, each edge 20ms after the previous; nodes fade up 30ms apart. */
const VMAP_DRAW_MS = 700
const VMAP_EDGE_STAGGER_MS = 20
const VMAP_FADE_STAGGER_MS = 30
/** The curve leaves the project dot this far to the left (px), so it clears the dot before turning. */
const VMAP_CURVE_PULL = 30

type TraceMode = 'auto' | 'tap'

/** Layout offset of `el` inside `root` (a positioned ancestor). Ignores transforms, so fade-ups don't skew it. */
function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== root) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { x, y }
}

/** First sentence, and the rest: the compact tier shows only the first. */
function splitLead(body: string): [string, string] {
  const match = /^([^]+?[.!?][”’"]?)\s+(\S[^]*)$/.exec(body)
  return match ? [match[1], match[2]] : [body, '']
}

function sheetCopy(node: MapNode, projects: Map<string, MapProject>, linked: MapNode[]) {
  const { eyebrow, title, body } = explain(node, projects, linked)
  const [lead, rest] = splitLead(body)
  return { eyebrow, title, lead, rest, link: node.kind === 'project' ? 'Open case study ↗' : 'See these projects ↗' }
}

function SheetBody({ lead, rest }: { lead: string; rest: string }) {
  return (
    <p className="vmap-sheet-body">
      {lead}
      {rest && <span className="vmap-sheet-rest"> {rest}</span>}
    </p>
  )
}

const SHEET_EMPTY = 'Tap any capability, project or technology to see how it connects.'

function VerticalMap({ map, projects }: { map: SystemMapData; projects: Map<string, MapProject> }) {
  const reducedMotion = useMediaQuery(REDUCED_MOTION)

  const section = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLDivElement>(null)
  /** Line anchors: the chip buttons, and each project's dot. */
  const anchors = useRef(new Map<string, HTMLElement>())
  const paths = useRef(new Map<string, SVGPathElement>())

  /** The stage fits under the header: only then is it pinned (and never under reduced motion). */
  const [fits, setFits] = useState(false)
  const fitsRef = useRef(false)
  const pinned = fits && !reducedMotion
  const pinnedRef = useRef(false)
  useEffect(() => {
    pinnedRef.current = pinned
  }, [pinned])

  const [mode, setMode] = useState<TraceMode>('auto')
  const [tapped, setTapped] = useState<string | null>(null)
  const [autoIndex, setAutoIndex] = useState(0)
  const autoIndexRef = useRef(0)
  const [draw, setDraw] = useState<'pending' | 'run' | 'done'>('pending')

  const count = map.projects.length
  const neighbours = useMemo(() => adjacency(map.edges), [map.edges])
  const byId = useMemo(() => new Map(map.nodes.map((node) => [node.id, node])), [map.nodes])

  /* ---------- Measure: stage fit, and every edge path written straight to the DOM ---------- */

  const measure = useCallback(() => {
    const sectionEl = section.current
    const stageEl = stage.current
    const probeEl = probe.current
    if (!sectionEl || !stageEl || !probeEl) return
    if (stageEl.offsetHeight === 0) return
    // Regular sizes when they fit; else the compact tier (tighter rows, one-sentence sheet) when that fits;
    // else regular sizes, unpinned. Written straight to the DOM: the stage's resize observer settles on the result.
    const room = probeEl.offsetHeight
    stageEl.dataset.density = 'regular'
    let stageH = stageEl.offsetHeight
    if (stageH > room) {
      stageEl.dataset.density = 'compact'
      stageH = stageEl.offsetHeight
      if (stageH > room) {
        stageEl.dataset.density = 'regular'
        stageH = stageEl.offsetHeight
      }
    }
    sectionEl.style.setProperty('--stage-h', `${stageH}px`)
    const nextFits = stageH <= room
    if (nextFits !== fitsRef.current) {
      fitsRef.current = nextFits
      setFits(nextFits)
    }

    for (const edge of map.edges) {
      const path = paths.current.get(edge.id)
      const from = anchors.current.get(edge.source)
      const to = anchors.current.get(edge.target)
      if (!path || !from || !to) continue
      const a = offsetWithin(from, stageEl)
      const b = offsetWithin(to, stageEl)
      const dotX = a.x + from.offsetWidth / 2
      const dotY = a.y + from.offsetHeight / 2
      const chipX = b.x + to.offsetWidth / 2
      // Capabilities sit above the projects (bottom centre), technologies below (top centre).
      const chipY = edge.target.startsWith('cap:') ? b.y + to.offsetHeight : b.y
      const midY = (dotY + chipY) / 2
      const f = (n: number) => n.toFixed(1)
      path.setAttribute('d', `M${f(dotX)} ${f(dotY)}C${f(dotX - VMAP_CURVE_PULL)} ${f(midY)} ${f(chipX)} ${f(midY)} ${f(chipX)} ${f(chipY)}`)
    }
  }, [map.edges])

  useEffect(() => {
    let cancelled = false
    measure()
    document.fonts?.ready.then(() => {
      if (!cancelled) measure()
    })
    // The stage for width and content changes; the probe for viewport height changes.
    const ro = new ResizeObserver(() => measure())
    if (stage.current) ro.observe(stage.current)
    if (probe.current) ro.observe(probe.current)
    return () => {
      cancelled = true
      ro.disconnect()
    }
  }, [measure])

  /* ---------- Auto-trace: scroll progress → project index, state only when the index changes ---------- */

  useStickyProgress(section, stage, 1, (progress) => {
    if (!pinnedRef.current) return
    const next = Math.min(count - 1, Math.floor(progress * count))
    if (next !== autoIndexRef.current) {
      autoIndexRef.current = next
      setAutoIndex(next)
    }
  })

  /* Tap mode ends when the section has fully left the viewport. */
  useEffect(() => {
    const el = section.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) return
      setMode('auto')
      setTapped(null)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  /* ---------- Draw-in, once, on first entry ---------- */

  useEffect(() => {
    if (draw !== 'pending') return
    if (reducedMotion) {
      setDraw('done')
      return
    }
    const el = stage.current
    if (!el) return
    let timer = 0
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        setDraw('run')
        timer = window.setTimeout(() => setDraw('done'), VMAP_DRAW_MS + VMAP_EDGE_STAGGER_MS * map.edges.length + 100)
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(timer)
    }
  }, [draw, reducedMotion, map.edges.length])

  /* ---------- Selection ---------- */

  function tap(id: string) {
    if (mode === 'tap' && tapped === id) {
      setTapped(null)
      return
    }
    setMode('tap')
    setTapped(id)
  }

  // Unpinned (too tall, or reduced motion): the first project until something is tapped.
  const active = mode === 'tap' ? tapped : (map.projects[pinned ? autoIndex : 0]?.id ?? null)
  const activeNode = active ? byId.get(active) : undefined
  const lit = active ? new Set([active, ...(neighbours.get(active) ?? [])]) : null
  const litColor = activeNode?.kind === 'project' ? activeNode.accent : undefined
  const nodeState = (id: string) => (lit ? (id === active ? 'active' : lit.has(id) ? 'lit' : 'dim') : undefined)
  const edgeState = (edge: MapEdge) => (active ? (edge.source === active || edge.target === active ? 'lit' : 'dim') : undefined)
  const linkedProjects = (node: MapNode) => map.projects.filter((item) => neighbours.get(node.id)?.has(item.id))

  const modeLabel = mode === 'tap' ? (tapped ? 'Tap again to clear' : 'Tap to trace') : pinned ? 'Scroll to trace' : 'Tap to trace'
  const sheet = activeNode ? sheetCopy(activeNode, projects, linkedProjects(activeNode)) : null

  const anchorRef = (id: string) => (el: HTMLElement | null) => {
    if (el) anchors.current.set(id, el)
    else anchors.current.delete(id)
  }

  let fadeIndex = 0
  const fade = () => ({ '--fade-delay': `${fadeIndex++ * VMAP_FADE_STAGGER_MS}ms` }) as CSSProperties

  function chip(node: MapNode) {
    return (
      <button
        key={node.id}
        ref={anchorRef(node.id)}
        type="button"
        className="mono vmap-chip vmap-fade"
        style={fade()}
        data-state={nodeState(node.id)}
        aria-pressed={active === node.id}
        aria-label={nodeLabel(node).replace(', case study', '')}
        onClick={() => tap(node.id)}
      >
        {node.label} · {node.count}
      </button>
    )
  }

  return (
    <div
      ref={section}
      className="vmap"
      data-pinned={pinned ? 'true' : undefined}
      style={{ '--count': count } as CSSProperties}
    >
      <div ref={probe} className="vmap-probe" aria-hidden="true" />
      <div ref={stage} className="vmap-stage" data-draw={draw}>
        <svg
          className="vmap-lines"
          aria-hidden="true"
          focusable="false"
          style={litColor ? ({ '--edge-lit': litColor } as CSSProperties) : undefined}
        >
          {map.edges.map((edge, i) => (
            <path
              key={edge.id}
              ref={(el) => {
                if (el) paths.current.set(edge.id, el)
                else paths.current.delete(edge.id)
              }}
              className="vmap-edge"
              pathLength={1}
              data-state={edgeState(edge)}
              style={{ '--draw-delay': `${i * VMAP_EDGE_STAGGER_MS}ms` } as CSSProperties}
            />
          ))}
        </svg>

        <div className="vmap-kicker mono">
          <span>
            <SectionLabel number="04">System map</SectionLabel>
          </span>
          <span>{modeLabel}</span>
        </div>

        <div className="vmap-cloud" role="group" aria-label="Capabilities">
          {map.capabilities.map(chip)}
        </div>

        <ul className="vmap-projects" aria-label="Projects">
          {map.projects.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                className="vmap-project vmap-fade"
                style={{ ...fade(), '--project-accent': node.accent } as CSSProperties}
                data-state={nodeState(node.id)}
                aria-pressed={active === node.id}
                onClick={() => tap(node.id)}
              >
                <span ref={anchorRef(node.id)} className="accent-dot vmap-dot" aria-hidden="true" />
                <span className="vmap-project-title">{node.label}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="vmap-cloud" role="group" aria-label="Technologies">
          {map.technologies.map(chip)}
        </div>

        {/* Every explanation is laid out invisibly in the same cell, so the sheet keeps the height of the tallest
            and the stage never changes size as the selection moves. */}
        <div className="vmap-sheet">
          {map.nodes.map((node) => {
            const copy = sheetCopy(node, projects, linkedProjects(node))
            return (
              <div key={node.id} className="vmap-sheet-sizer" aria-hidden="true">
                <p className="mono vmap-sheet-eyebrow">{copy.eyebrow}</p>
                <p className="vmap-sheet-title">{copy.title}</p>
                <SheetBody lead={copy.lead} rest={copy.rest} />
                <span className="mono vmap-sheet-link">{copy.link}</span>
              </div>
            )
          })}
          <div className="vmap-sheet-live" aria-live="polite">
            {sheet && activeNode ? (
              <>
                <p className="mono vmap-sheet-eyebrow">{sheet.eyebrow}</p>
                <p className="vmap-sheet-title">{sheet.title}</p>
                <SheetBody lead={sheet.lead} rest={sheet.rest} />
                <Link href={activeNode.href} className="mono vmap-sheet-link">
                  {sheet.link}
                </Link>
              </>
            ) : (
              <p className="vmap-sheet-body">{SHEET_EMPTY}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Public component ---------- */

/**
 * Home "System map". Server-renders the vertical (mobile) map; wide screens swap to the SVG constellation on mount.
 * Only one layout is ever in the DOM.
 */
export function SystemMap({ map, projects }: { map: SystemMapData; projects: MapProject[] }) {
  const wide = useMediaQuery(WIDE)
  const bySlug = useMemo(() => new Map(projects.map((project) => [project.slug, project])), [projects])
  return wide ? <Constellation map={map} projects={bySlug} /> : <VerticalMap map={map} projects={bySlug} />
}

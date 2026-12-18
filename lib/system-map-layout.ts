// Geometry of the desktop constellation, in viewBox units. Pure: no React, no DOM.
//
// Edges are routed so they never cross label text:
// - Every edge starts at its project. Capability edges leave from the project's dot (left of its label) and
//   run horizontally, at the project's own y, out to a shared left gate; technology edges leave 10 units after
//   the label's right end and run out to a shared right gate. The gates sit outside every project label.
// - Between the gate and the capability/technology pin the edge is a cubic bézier. It stays in the x-range
//   between the gate and the pin, which holds no project labels; capability labels sit left of their pins
//   and technology labels right of theirs, so the curve never reaches them either.

import type { MapEdge, MapNode, SystemMap } from './system-map'

export const VIEW_W = 1200
export const VIEW_H = 680
export const Y_TOP = 50
export const Y_BOTTOM = 630

/** Column x and how far its arc bows at the middle (negative bows left). */
export const COLUMNS = {
  capability: { x: 240, bow: -30 },
  project: { x: 600, bow: -14 },
  technology: { x: 960, bow: 30 },
} as const

export const PROJECT_FONT = 22
export const MONO_FONT = 11
/** Project dot radius (8px dot) and the space between dot and title. */
export const DOT_R = 4
export const DOT_GAP = 10
/** Capability/technology pin radius and the space between pin and label. */
export const PIN_R = 3
export const PIN_GAP = 12
/** Space between a project label's right end and its technology edges. */
export const LABEL_PAD = 10
/** Space between the outermost project label and the gate where edges turn into curves. */
export const GATE_PAD = 14

export type Layer = keyof typeof COLUMNS
export type Point = { x: number; y: number }
export type Offsets = Record<Layer, Point>

/** A project label: dot, then title. `left` is the dot's left edge, `right` the title's end. */
export type ProjectBox = { y: number; left: number; dotX: number; textX: number; right: number; centre: number }

export type Layout = {
  points: Map<string, Point>
  boxes: Map<string, ProjectBox>
  gateLeft: number
  gateRight: number
}

/** Mono label width estimate (DM Mono advance .6em + .08em tracking). Used for hit areas and checks only. */
export const monoWidth = (text: string) => text.length * MONO_FONT * 0.68
export const monoText = (node: MapNode) => `${node.label} · ${node.count}`

function columnPoints(count: number, layer: Layer): Point[] {
  const { x, bow } = COLUMNS[layer]
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1)
    return { x: x + bow * Math.sin(Math.PI * t), y: Y_TOP + t * (Y_BOTTOM - Y_TOP) }
  })
}

/** `widths[i]` is the rendered width of project i's title. */
export function computeLayout(map: SystemMap, widths: number[]): Layout {
  const points = new Map<string, Point>()
  const place = (nodes: MapNode[], layer: Layer) => columnPoints(nodes.length, layer).forEach((p, i) => points.set(nodes[i].id, p))
  place(map.capabilities, 'capability')
  place(map.projects, 'project')
  place(map.technologies, 'technology')

  const boxes = new Map<string, ProjectBox>()
  map.projects.forEach((node, i) => {
    const p = points.get(node.id)!
    const total = DOT_R * 2 + DOT_GAP + widths[i]
    const left = p.x - total / 2
    boxes.set(node.id, { y: p.y, left, dotX: left + DOT_R, textX: left + DOT_R * 2 + DOT_GAP, right: left + total, centre: p.x })
  })

  const all = [...boxes.values()]
  const gateLeft = Math.min(...all.map((box) => box.left)) - GATE_PAD
  const gateRight = Math.max(...all.map((box) => box.right)) + LABEL_PAD + GATE_PAD
  return { points, boxes, gateLeft, gateRight }
}

const ZERO = { x: 0, y: 0 }

/** The two pieces of an edge: a straight run at the project's y, then a curve to the pin. */
export function edgeSegments(edge: MapEdge, layout: Layout, offsets?: Offsets) {
  const box = layout.boxes.get(edge.source)!
  const pin = layout.points.get(edge.target)!
  const toCapability = edge.target.startsWith('cap:')
  const po = offsets?.project ?? ZERO
  const to = offsets?.[toCapability ? 'capability' : 'technology'] ?? ZERO
  const y = box.y + po.y

  const start = { x: (toCapability ? box.left : box.right + LABEL_PAD) + po.x, y }
  const gate = { x: (toCapability ? layout.gateLeft : layout.gateRight) + po.x, y }
  const tip = { x: pin.x + (toCapability ? PIN_R + 3 : -(PIN_R + 3)) + to.x, y: pin.y + to.y }
  const k = (tip.x - gate.x) / 2
  return {
    line: [start, gate] as const,
    curve: [gate, { x: gate.x + k, y: gate.y }, { x: tip.x - k, y: tip.y }, tip] as const,
  }
}

const f = (n: number) => n.toFixed(1)

export function edgePath(edge: MapEdge, layout: Layout, offsets?: Offsets) {
  const { line, curve } = edgeSegments(edge, layout, offsets)
  const [, c1, c2, end] = curve
  return `M${f(line[0].x)} ${f(line[0].y)} L${f(line[1].x)} ${f(line[1].y)} C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(end.x)} ${f(end.y)}`
}

// Target points for ParticleMark: the N fitted into a box and sampled on a jittered grid. Pure: no DOM.

type Point = readonly [number, number]
export type MarkGeometry = { width: number; height: number; polygons: readonly (readonly Point[])[] }

/** Small seeded PRNG (mulberry32): the same layout and texture on every render. */
export function createRandom(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Even-odd ray cast. */
function inPolygon(x: number, y: number, polygon: readonly Point[]) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export type MarkPoints = {
  xs: Float32Array
  ys: Float32Array
  count: number
  /** CSS px per mark unit, and the mark's drawn box inside the canvas. */
  scale: number
  left: number
  top: number
}

/**
 * Fit the mark inside `width × height` (contain, `padding` of each side, centred) and sample it on a jittered
 * grid with `spacing` CSS px. Above `cap`, a seeded random subset is kept.
 */
export function sampleMarkPoints({
  width,
  height,
  mark,
  padding,
  spacing,
  cap,
  seed,
}: {
  width: number
  height: number
  mark: MarkGeometry
  padding: number
  spacing: number
  cap: number
  seed: number
}): MarkPoints {
  const scale = Math.max(0, Math.min((width * (1 - padding * 2)) / mark.width, (height * (1 - padding * 2)) / mark.height))
  const left = (width - mark.width * scale) / 2
  const top = (height - mark.height * scale) / 2
  const random = createRandom(seed)
  const xs: number[] = []
  const ys: number[] = []

  if (scale > 0 && spacing > 0) {
    const cols = Math.ceil((mark.width * scale) / spacing)
    const rows = Math.ceil((mark.height * scale) / spacing)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Cell centre plus up to ±30% of a cell of jitter.
        const x = left + (c + 0.5 + (random() - 0.5) * 0.6) * spacing
        const y = top + (r + 0.5 + (random() - 0.5) * 0.6) * spacing
        const mx = (x - left) / scale
        const my = (y - top) / scale
        if (mark.polygons.some((polygon) => inPolygon(mx, my, polygon))) {
          xs.push(x)
          ys.push(y)
        }
      }
    }
  }

  // Over the cap: shuffle (seeded) and keep the first `cap`.
  const order = xs.map((_, i) => i)
  if (order.length > cap) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    order.length = cap
  }

  return {
    xs: Float32Array.from(order, (i) => xs[i]),
    ys: Float32Array.from(order, (i) => ys[i]),
    count: order.length,
    scale,
    left,
    top,
  }
}

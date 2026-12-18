// The NorthStack N, from northstack-brand-pack/logo/northstack-mark-ink.svg.
// NORTHSTACK_MARK is the single source of the geometry: the SVG below and the particle mark both use it.

type Point = readonly [number, number]

export const NORTHSTACK_MARK: { width: number; height: number; polygons: readonly (readonly Point[])[] } = {
  width: 323,
  height: 394,
  polygons: [
    [[0, 0], [242, 394], [323, 394], [323, 0], [242, 0], [242, 262], [81, 0]],
    [[0, 121], [0, 394], [81, 394], [81, 253]],
  ],
}

/** "M0 0L242 394…Z": the same path data as the brand SVG. */
const toPath = (polygon: readonly Point[]) => `M${polygon.map(([x, y]) => `${x} ${y}`).join('L')}Z`
const PATHS = NORTHSTACK_MARK.polygons.map(toPath)

type Props = {
  /** Height in px; the width follows the mark's proportions. */
  size?: number
  /** Accessible name. Without one the mark is decorative and hidden from assistive tech. */
  title?: string
  className?: string
}

export function NorthStackMark({ size = 24, title, className }: Props) {
  const { width, height } = NORTHSTACK_MARK
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      height={size}
      width={Math.round(((size * width) / height) * 100) / 100}
      fill="currentColor"
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true, focusable: false })}
    >
      {title && <title>{title}</title>}
      {PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

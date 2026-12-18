// The NorthStack N, from northstack-brand-pack/logo/northstack-mark-ink.svg. Drawn in currentColor.

const VIEW_W = 323
const VIEW_H = 394

type Props = {
  /** Height in px; the width follows the mark's proportions. */
  size?: number
  /** Accessible name. Without one the mark is decorative and hidden from assistive tech. */
  title?: string
  className?: string
}

export function NorthStackMark({ size = 24, title, className }: Props) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      height={size}
      width={Math.round((size * VIEW_W) / VIEW_H * 100) / 100}
      fill="currentColor"
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true, focusable: false })}
    >
      {title && <title>{title}</title>}
      <path d="M0 0L242 394L323 394L323 0L242 0L242 262L81 0Z" />
      <path d="M0 121L0 394L81 394L81 253Z" />
    </svg>
  )
}

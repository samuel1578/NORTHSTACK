import type { CSSProperties, ReactNode } from 'react'

/** Stagger for a `[data-reveal]` element: applied as its transition-delay. */
export const revealDelay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties

/** `data-reveal="mask"`: the text rises into a clipped line box. Put it inside the heading. */
export function RevealMask({ children, delay }: { children: ReactNode; delay?: number }) {
  return (
    <span className="reveal-mask" data-reveal="mask" style={delay ? revealDelay(delay) : undefined}>
      <span className="reveal-inner">{children}</span>
    </span>
  )
}

import type { CSSProperties, ReactNode } from 'react'

export type RevealVariant = 'up' | 'mask' | 'line'

/** Stagger for a `[data-reveal]` element: applied as its transition-delay. */
export const revealDelay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties

/**
 * Props for a reveal target. Spread them on the element: `<div {...reveal('up', 120)}>`.
 * RevealObserver adds `data-revealed` to the DOM, and content inside a Suspense boundary can hydrate after
 * that has happened, so every target opts out of React's extra-attribute hydration check.
 */
export function reveal(variant: RevealVariant, delay?: number) {
  return {
    'data-reveal': variant,
    suppressHydrationWarning: true,
    ...(delay ? { style: revealDelay(delay) } : {}),
  }
}

/** `data-reveal="mask"`: the text rises into a clipped line box. Put it inside the heading. */
export function RevealMask({ children, delay }: { children: ReactNode; delay?: number }) {
  return (
    <span className="reveal-mask" {...reveal('mask', delay)}>
      <span className="reveal-inner">{children}</span>
    </span>
  )
}

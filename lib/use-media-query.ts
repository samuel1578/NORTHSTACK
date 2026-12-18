'use client'

import { useSyncExternalStore } from 'react'

export const FINE_POINTER = '(hover: hover) and (pointer: fine)'
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

/** Live `matchMedia` result. False during SSR and hydration, then the real value. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

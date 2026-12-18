'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

const PENDING = '[data-reveal]:not([data-revealed])'

/**
 * Site-wide scroll reveals. Adds `js-reveal` to <html> (the CSS hides nothing without it) and marks each
 * `[data-reveal]` element `data-revealed` the first time it enters the viewport. Never reverses.
 */
export function RevealObserver() {
  const pathname = usePathname()
  const rescan = useRef<() => void>(() => {})

  useEffect(() => {
    // Already on screen when JS arrives: keep it shown, so server-rendered content doesn't blink out and back.
    for (const el of document.querySelectorAll(PENDING)) {
      const rect = el.getBoundingClientRect()
      if (rect.top < window.innerHeight && rect.bottom > 0) el.setAttribute('data-revealed', '')
    }
    document.documentElement.classList.add('js-reveal')

    if (!('IntersectionObserver' in window)) {
      const revealAll = () => document.querySelectorAll(PENDING).forEach((el) => el.setAttribute('data-revealed', ''))
      revealAll()
      rescan.current = revealAll
      return () => {
        rescan.current = () => {}
      }
    }

    const onEnter: IntersectionObserverCallback = (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-revealed', '')
        observer.unobserve(entry.target)
      }
    }
    const io = new IntersectionObserver(onEnter, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' })
    // `data-reveal-eager`: starts a quarter-screen early, so it has already arrived when a hand-off lands on it.
    const eagerIo = new IntersectionObserver(onEnter, { threshold: 0.15, rootMargin: '0px 0px 25% 0px' })

    let frame = 0
    const scan = () => {
      frame = 0
      document
        .querySelectorAll(PENDING)
        .forEach((el) => (el.hasAttribute('data-reveal-eager') ? eagerIo : io).observe(el))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(scan)
    }

    scan()
    // Content that mounts without a route change (the /work filter, Suspense swaps) is picked up here.
    const mo = new MutationObserver(schedule)
    mo.observe(document.body, { childList: true, subtree: true })
    rescan.current = schedule

    return () => {
      io.disconnect()
      eagerIo.disconnect()
      mo.disconnect()
      cancelAnimationFrame(frame)
      rescan.current = () => {}
    }
  }, [])

  useEffect(() => {
    rescan.current()
  }, [pathname])

  return null
}

'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { createVisitTracker, isContactLink, isTrackedPath } from '@/lib/visit-tracker'
import type { VisitPayload } from '@/lib/visits'

const ENDPOINT = '/api/visit'

/** Never throws, and nothing waits for it. */
function send(payload: VisitPayload) {
  const body = JSON.stringify(payload)
  try {
    if (navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }))) return
  } catch {
    // No sendBeacon, or it refused this content type: use fetch.
  }
  fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {})
}

type Tracker = ReturnType<typeof createVisitTracker>

/** Module state: kept in memory until the tab closes or reloads, and shared by Strict Mode's repeated effects. */
let tracker: Tracker | null = null
let isFirstPage = true

function getTracker(): Tracker {
  // randomUUID is missing on plain http addresses; the visit is then sent without a session.
  tracker ??= createVisitTracker({ send, now: () => performance.now(), sessionId: globalThis.crypto?.randomUUID?.() })
  return tracker
}

function measureScroll() {
  const { scrollHeight } = document.documentElement
  if (scrollHeight > 0) getTracker().scrolled(((window.scrollY + window.innerHeight) / scrollHeight) * 100)
}

function startView(pathname: string) {
  const query = new URLSearchParams(window.location.search)
  getTracker().view(pathname, {
    // document.referrer never changes during a visit, so it only describes the first page.
    referrer: (isFirstPage && document.referrer) || undefined,
    utmSource: query.get('utm_source') ?? undefined,
    utmMedium: query.get('utm_medium') ?? undefined,
    utmCampaign: query.get('utm_campaign') ?? undefined,
    screenW: window.screen.width,
    screenH: window.screen.height,
    viewportW: window.innerWidth,
    viewportH: window.innerHeight,
  })
  isFirstPage = false
  measureScroll()
}

/** Visit logging for public pages. Renders nothing and stores nothing in the browser. */
export function VisitBeacon() {
  const pathname = usePathname()

  useEffect(() => {
    if (!isTrackedPath(pathname)) {
      isFirstPage = false
      getTracker().stop()
      return
    }
    // Chrome can load a page before the visitor opens it. Count it only once it is really shown.
    if (!(document as Document & { prerendering?: boolean }).prerendering) {
      startView(pathname)
      return
    }
    const onShown = () => startView(pathname)
    document.addEventListener('prerenderingchange', onShown, { once: true })
    return () => document.removeEventListener('prerenderingchange', onShown)
  }, [pathname])

  useEffect(() => {
    const onHide = () => getTracker().leave()
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') onHide()
    }
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (link instanceof HTMLAnchorElement && isContactLink(link.href)) getTracker().contactClick()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onHide)
    window.addEventListener('scroll', measureScroll, { passive: true })
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('scroll', measureScroll)
      document.removeEventListener('click', onClick, true)
    }
  }, [])

  return null
}

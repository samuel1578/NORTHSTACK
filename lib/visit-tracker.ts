import type { PageviewPayload, VisitPayload } from '@/lib/visits'

/* What the visit beacon sends, and when. No React and no browser APIs, so it can be tested. */

/** The longest visit the database accepts: a tab left open for a day. */
const MAX_DURATION_MS = 86_400_000

type TrackerDeps = { send: (payload: VisitPayload) => void; now: () => number; sessionId?: string }

export function createVisitTracker({ send, now, sessionId }: TrackerDeps) {
  let current: { path: string; startedAt: number; scrollPct: number; left: boolean } | null = null

  /** Sends page_leave for the current page, once. */
  function leave() {
    if (!current || current.left) return
    current.left = true
    const durationMs = Math.min(MAX_DURATION_MS, Math.max(0, Math.round(now() - current.startedAt)))
    send({ type: 'event', name: 'page_leave', sessionId, path: current.path, durationMs, scrollPct: current.scrollPct })
  }

  return {
    /** A page is showing. Repeat calls for the same page do nothing, so React Strict Mode cannot send it twice. */
    view(path: string, details: Omit<PageviewPayload, 'type' | 'path' | 'sessionId'>) {
      if (current?.path === path) return
      leave()
      current = { path, startedAt: now(), scrollPct: 0, left: false }
      send({ type: 'pageview', sessionId, path, ...details })
    },
    leave,
    /** Leaves for a page that is not tracked, such as /admin. */
    stop() {
      leave()
      current = null
    },
    scrolled(pct: number) {
      if (current && Number.isFinite(pct)) current.scrollPct = Math.max(current.scrollPct, Math.min(100, Math.max(0, Math.round(pct))))
    },
    contactClick() {
      if (current) send({ type: 'event', name: 'contact_click', sessionId, path: current.path })
    },
  }
}

/** True for the WhatsApp, email and phone links on the site. */
export const isContactLink = (href: string) => /^(mailto:|tel:|https:\/\/wa\.me\/)/i.test(href)

export const isTrackedPath = (pathname: string) => !/^\/admin(\/|$)/.test(pathname)

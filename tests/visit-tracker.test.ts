import { describe, expect, it } from 'vitest'
import { createVisitTracker, isContactLink, isTrackedPath } from '@/lib/visit-tracker'
import type { VisitPayload } from '@/lib/visits'

function setup() {
  const sent: VisitPayload[] = []
  let time = 0
  const tracker = createVisitTracker({ send: (payload) => void sent.push(payload), now: () => time, sessionId: 's' })
  return { sent, tracker, wait: (ms: number) => (time += ms), kinds: () => sent.map((p) => `${p.type === 'event' ? p.name : p.type} ${p.path}`) }
}

describe('createVisitTracker', () => {
  it('sends one pageview when Strict Mode repeats the effect', () => {
    const { tracker, kinds } = setup()
    tracker.view('/', {})
    tracker.view('/', {})
    expect(kinds()).toEqual(['pageview /'])
  })
  it('sends page_leave before the next pageview, with time and deepest scroll', () => {
    const { tracker, sent, wait, kinds } = setup()
    tracker.view('/', {})
    tracker.scrolled(70.4)
    tracker.scrolled(20)
    wait(1500.6)
    tracker.view('/work', {})
    expect(kinds()).toEqual(['pageview /', 'page_leave /', 'pageview /work'])
    expect(sent[1]).toMatchObject({ durationMs: 1501, scrollPct: 70, sessionId: 's' })
  })
  it('sends page_leave once, even if the tab is hidden twice and then navigates', () => {
    const { tracker, kinds } = setup()
    tracker.view('/', {})
    tracker.leave()
    tracker.leave()
    tracker.view('/work', {})
    expect(kinds()).toEqual(['pageview /', 'page_leave /', 'pageview /work'])
  })
  it('counts a return to an earlier page, and stops on untracked pages', () => {
    const { tracker, kinds } = setup()
    tracker.view('/', {})
    tracker.stop()
    tracker.leave()
    tracker.contactClick()
    tracker.view('/', {})
    expect(kinds()).toEqual(['pageview /', 'page_leave /', 'pageview /'])
  })
  it('stays inside the database limits', () => {
    const { tracker, sent, wait } = setup()
    tracker.view('/', {})
    tracker.scrolled(140)
    tracker.scrolled(NaN)
    wait(9e8)
    tracker.leave()
    expect(sent[1]).toMatchObject({ durationMs: 86_400_000, scrollPct: 100 })
  })
})

it.each([
  ['https://wa.me/233505643297?text=Hi', true],
  ['mailto:a@b.c', true],
  ['tel:+233505643297', true],
  ['https://github.com/x', false],
  ['https://evil.com/wa.me/', false],
])('isContactLink(%s) → %s', (href, expected) => expect(isContactLink(href)).toBe(expected))

it.each([['/admin', false], ['/admin/visitors', false], ['/', true], ['/administrator', true]])('isTrackedPath(%s) → %s', (path, expected) =>
  expect(isTrackedPath(path)).toBe(expected),
)

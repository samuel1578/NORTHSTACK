import { NextRequest, type NextFetchEvent } from 'next/server'
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updateSession } from '@/lib/supabase/proxy'
import { insertVisit } from '@/lib/visits-db'
import { config, proxy } from '@/proxy'

vi.mock('@/lib/supabase/proxy', () => ({ updateSession: vi.fn(async () => new Response('session')) }))
vi.mock('@/lib/visits-db', () => ({ insertVisit: vi.fn(async () => {}) }))

const matches = (url: string, headers: Record<string, string> = {}) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url, headers })

describe('matcher', () => {
  it.each(['/', '/work', '/work/hammah', '/contact', '/privacy', '/no/such-page', '/administrator', '/apiary', '/v1.2/page', '/admin', '/admin/visitors', '/api/quote', '/api/visit'])(
    'runs on %s',
    (url) => expect(matches(url)).toBe(true),
  )
  it.each(['/_next/static/chunks/a.js', '/_next/image', '/favicon.ico', '/robots.txt', '/opengraph-image.png', '/work/hammah/cover.webp', '/_vercel/insights/view'])(
    'skips %s',
    (url) => expect(matches(url)).toBe(false),
  )
  it.each<Record<string, string>>([{ rsc: '1' }, { 'next-router-prefetch': '1' }])('skips public data requests with %j, but still guards admin and API', (headers) => {
    expect(matches('/work', headers)).toBe(false)
    expect(matches('/admin/visitors', headers)).toBe(true)
    expect(matches('/api/quote', headers)).toBe(true)
  })
})

describe('proxy', () => {
  const waitUntil = vi.fn()
  const run = (path: string) =>
    proxy(new NextRequest(`https://www.northstackgh.tech${path}`, { headers: { 'sec-fetch-dest': 'document' } }), { waitUntil } as unknown as NextFetchEvent)

  beforeEach(() => {
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '')
  })
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllEnvs()
  })

  it.each(['/admin', '/admin/visitors', '/api/quote', '/%61dmin'])('%s: refreshes the session and logs nothing', async (path) => {
    await run(path)
    expect(updateSession).toHaveBeenCalledTimes(1)
    expect(insertVisit).not.toHaveBeenCalled()
  })
  it('/api/visit: neither', async () => {
    await run('/api/visit')
    expect(updateSession).not.toHaveBeenCalled()
    expect(insertVisit).not.toHaveBeenCalled()
  })
  it('public pages: logs in the background, with no session work', async () => {
    const response = await run('/work')
    expect(response.headers.get('x-middleware-next')).toBe('1')
    expect(updateSession).not.toHaveBeenCalled()
    expect(insertVisit).toHaveBeenCalledTimes(1)
    expect(waitUntil).toHaveBeenCalledTimes(1)
  })
  it.each(['development', ''])('VERCEL_ENV %j: logs nothing', async (value) => {
    vi.stubEnv('VERCEL_ENV', value)
    await run('/work')
    expect(insertVisit).not.toHaveBeenCalled()
  })
})

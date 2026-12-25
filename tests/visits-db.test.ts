import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { insertVisit } from '@/lib/visits-db'
import type { VisitRow } from '@/lib/visits-server'

const row = { source: 'request', path: '/', environment: 'production' } as VisitRow
const fetchMock = vi.fn(async (_url: unknown, _init?: RequestInit) => new Response(null, { status: 201 }))

describe('insertVisit', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://project.supabase.co')
    vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_test')
  })
  afterEach(() => {
    fetchMock.mockClear()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('inserts without asking for the row back, which the grant would refuse', async () => {
    await insertVisit(row)
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toBe('https://project.supabase.co/rest/v1/visit_events')
    expect(init?.method).toBe('POST')
    expect(new Headers(init?.headers).get('prefer') ?? '').not.toContain('return=representation')
  })
  it.each(['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SECRET_KEY'])('skips quietly without %s', async (name) => {
    vi.stubEnv(name, '')
    await expect(insertVisit(row)).resolves.toBeUndefined()
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('reports a refused insert to the caller', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ code: '42501', message: 'denied' }, { status: 403 }))
    await expect(insertVisit(row)).rejects.toMatchObject({ code: '42501' })
  })
})

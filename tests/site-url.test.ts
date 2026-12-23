import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveSiteUrl } from '@/lib/site'

describe('resolveSiteUrl', () => {
  afterEach(() => vi.unstubAllEnvs())

  it.each(['', 'http://localhost:3000', 'http://127.0.0.1:3000/'])('never uses localhost in a production build (%j)', (url) => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', url)
    expect(resolveSiteUrl()).toBe('https://www.northstackgh.tech')
  })
  it('keeps a real address, without its trailing slash', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com/')
    expect(resolveSiteUrl()).toBe('https://example.com')
  })
  it('uses localhost in development', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    expect(resolveSiteUrl()).toBe('http://localhost:3000')
  })
})

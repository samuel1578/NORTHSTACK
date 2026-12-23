import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allowedOrigins } from '@/lib/env'

describe('allowedOrigins', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://www.northstackgh.tech/')
    vi.stubEnv('VERCEL_URL', '')
    vi.stubEnv('VERCEL_BRANCH_URL', '')
  })
  afterEach(() => vi.unstubAllEnvs())

  it.each(['https://www.northstackgh.tech', 'https://northstackgh.tech/'])('allows www and apex for %s', (url) => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', url)
    expect(allowedOrigins().sort()).toEqual(['https://northstackgh.tech', 'https://www.northstackgh.tech'])
  })
  it('adds the Vercel deployment and branch addresses', () => {
    vi.stubEnv('VERCEL_URL', 'northstack-abc.vercel.app')
    vi.stubEnv('VERCEL_BRANCH_URL', 'northstack-git-x.vercel.app')
    expect(allowedOrigins()).toEqual(expect.arrayContaining(['https://northstack-abc.vercel.app', 'https://northstack-git-x.vercel.app']))
  })
  it('allows localhost in development only', () => {
    expect(allowedOrigins()).not.toContain('http://localhost:3000')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '')
    vi.stubEnv('NODE_ENV', 'development')
    expect(allowedOrigins()).toEqual(['http://localhost:3000'])
  })
  it.each(['', 'http://localhost:3000'])('still allows the live site in production when the site URL is %j', (url) => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', url)
    expect(allowedOrigins().sort()).toEqual(['https://northstackgh.tech', 'https://www.northstackgh.tech'])
  })
  it('never lists look-alikes', () => {
    expect(allowedOrigins()).not.toContain('https://evil.northstackgh.tech.attacker.com')
    expect(allowedOrigins()).not.toContain('null')
  })
})

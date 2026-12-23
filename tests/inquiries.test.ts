import { describe, expect, it } from 'vitest'
import { isUuid, parseLinks, parseListParams, relativeTime, searchFilter } from '@/lib/inquiries'

describe('parseListParams', () => {
  it('falls back to safe defaults', () => {
    expect(parseListParams({})).toEqual({ filter: 'active', q: '', page: 1 })
    expect(parseListParams({ status: 'nope', page: '-3', q: ['a', 'b'] })).toEqual({ filter: 'active', q: 'a', page: 1 })
  })
  it('reads valid values', () => {
    expect(parseListParams({ status: 'in_review', page: '2', q: ' ama ' })).toEqual({ filter: 'in_review', q: 'ama', page: 2 })
  })
})

describe('searchFilter', () => {
  it('quotes the term so it cannot add filters of its own', () => {
    expect(searchFilter('a,status.eq.won)')).toBe(
      ['name', 'business', 'reference', 'email'].map((column) => `${column}.ilike."%a,status.eq.won)%"`).join(','),
    )
  })
  it('escapes quotes, backslashes and LIKE wildcards', () => {
    expect(searchFilter('a"b')).toContain('"%a\\"b%"')
    expect(searchFilter('50%_x')).toContain('"%50\\\\%\\\\_x%"')
  })
})

describe('parseLinks', () => {
  it('links web addresses only', () => {
    expect(parseLinks('https://a.com/x, b.com.gh and javascript:alert(1)')).toEqual([
      { text: 'https://a.com/x', href: 'https://a.com/x' },
      { text: 'b.com.gh', href: 'https://b.com.gh/' },
      { text: 'and', href: null },
      { text: 'javascript:alert(1)', href: null },
    ])
  })
})

it('isUuid', () => {
  expect(isUuid('00000000-0000-4000-8000-00000000000a')).toBe(true)
  expect(isUuid('1 or 1=1')).toBe(false)
})

it('relativeTime', () => {
  const now = Date.parse('2026-12-23T12:00:00Z')
  expect(relativeTime('2026-12-23T11:59:50Z', now)).toBe('just now')
  expect(relativeTime('2026-12-23T11:55:00Z', now)).toBe('5 minutes ago')
  expect(relativeTime('2026-12-23T09:00:00Z', now)).toBe('3 hours ago')
  expect(relativeTime('2026-12-20T12:00:00Z', now)).toBe('3 days ago')
})

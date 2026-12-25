import { describe, expect, it } from 'vitest'
import {
  cleanPath,
  countValues,
  countryName,
  externalHost,
  formatDuration,
  isPageLoad,
  parseVisitParams,
  periodStart,
  safeDecode,
  visitEnvironment,
  visitorsUrl,
} from '@/lib/visits'

describe('visitEnvironment', () => {
  it.each([
    ['production', 'production'],
    ['preview', 'preview'],
    ['development', null],
    ['', null],
    ['Production', null],
  ])('%j → %j', (value, expected) => expect(visitEnvironment(value)).toBe(expected))
})

describe('isPageLoad', () => {
  it.each<[string, string, Record<string, string>, boolean]>([
    ['a navigation', 'GET', { 'sec-fetch-dest': 'document' }, true],
    ['an old browser or bot asking for HTML', 'GET', { accept: 'text/html,*/*' }, true],
    ['a fetch, even if it accepts HTML', 'GET', { 'sec-fetch-dest': 'empty', accept: 'text/html' }, false],
    ['an iframe', 'GET', { 'sec-fetch-dest': 'iframe' }, false],
    ['no useful headers', 'GET', {}, false],
    ['accept anything', 'GET', { accept: '*/*' }, false],
    ['purpose: prefetch', 'GET', { 'sec-fetch-dest': 'document', purpose: 'prefetch' }, false],
    ['a prerender', 'GET', { 'sec-fetch-dest': 'document', 'sec-purpose': 'prefetch;prerender' }, false],
    ['HEAD', 'HEAD', { 'sec-fetch-dest': 'document' }, false],
    ['POST', 'POST', { 'sec-fetch-dest': 'document' }, false],
  ])('%s', (_label, method, headers, expected) => expect(isPageLoad(method, new Headers(headers))).toBe(expected))
})

describe('cleaning', () => {
  it.each([
    ['/work', '/work'],
    ['/work?token=secret#top', '/work'],
    ['/?utm_source=x', '/'],
    ['/a\u0000b', '/ab'],
    ['/100%', '/100%'],
    ['work', null],
    ['https://x.com/', null],
    ['', null],
    [5, null],
  ])('cleanPath(%j) → %j', (value, expected) => expect(cleanPath(value)).toBe(expected))
  it('cuts long paths to the column limit', () => expect(cleanPath(`/${'x'.repeat(900)}`)).toHaveLength(512))
  it.each([
    ['https://www.google.com/search?q=private', 'www.google.com'],
    ['https://www.northstackgh.tech/work', null],
    ['android-app://com.google.android.gm', null],
    ['nonsense', null],
    ['', null],
    [undefined, null],
  ])('externalHost(%j) → %j', (value, expected) => expect(externalHost(value, ['www.northstackgh.tech'])).toBe(expected))
  it('decodes safely', () => {
    expect(safeDecode('S%C3%A3o%20Paulo')).toBe('São Paulo')
    expect(safeDecode('%E0%A4%A')).toBe('%E0%A4%A')
  })
})

describe('visitors filters', () => {
  const defaults = { period: '7d', environment: 'production', hideBots: true, page: 1, ipPage: 1 }
  it('defaults to production with bots hidden, and ignores bad values', () => {
    expect(parseVisitParams({})).toEqual(defaults)
    expect(parseVisitParams({ period: '1y', env: 'development', bots: 'no', page: '-1', ips: '1e9' })).toEqual(defaults)
  })
  it('round-trips through the URL', () => {
    const params = { period: '24h', environment: 'preview', hideBots: false, page: 2, ipPage: 3 } as const
    const url = new URL(visitorsUrl(params), 'http://x')
    expect(parseVisitParams(Object.fromEntries(url.searchParams))).toEqual(params)
  })
  it('works out when the period starts', () => expect(periodStart('24h', Date.UTC(2026, 0, 2))).toBe('2026-01-01T00:00:00.000Z'))
})

describe('display', () => {
  it('counts values, most frequent first', () => {
    expect(countValues(['GH', null, 'GH', 'NG', null, 'GH'], 2)).toEqual([{ value: 'GH', count: 3 }, { value: null, count: 2 }])
  })
  it('names countries and survives odd codes', () => {
    expect([countryName('GH'), countryName(null), countryName('1')]).toEqual(['Ghana', 'Unknown', '1'])
  })
  it('formats durations', () => {
    expect([4_400, 185_000, 3_720_000].map(formatDuration)).toEqual(['4s', '3m 05s', '1h 02m'])
  })
})

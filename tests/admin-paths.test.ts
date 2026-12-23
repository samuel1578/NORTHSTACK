import { describe, expect, it } from 'vitest'
import { adminRedirect, safeAdminPath } from '@/lib/admin-paths'

describe('adminRedirect', () => {
  it.each([
    ['/admin', false, '/admin/login?next=%2Fadmin'],
    ['/admin/inquiries/1', false, '/admin/login?next=%2Fadmin%2Finquiries%2F1'],
    ['/admin/login', false, null],
    ['/admin/login/', false, null],
    ['/admin/login-help', false, '/admin/login?next=%2Fadmin%2Flogin-help'],
    ['/admin/inquiries', true, null],
    ['/api/quote', false, null],
    ['/administrator', false, null],
  ])('%s signed in: %s → %s', (pathname, signedIn, expected) => {
    expect(adminRedirect(pathname, signedIn)).toBe(expected)
  })
})

describe('safeAdminPath', () => {
  it.each(['/admin', '/admin/inquiries', '/admin/inquiries?status=new&page=2'])('keeps %s', (path) => {
    expect(safeAdminPath(path)).toBe(path)
  })
  it.each([
    '//evil.com', 'https://evil.com', 'https://evil.com/admin', '/admin/../', '/admin/../admin', '/admin/%2e%2e/x', '/admin//evil.com',
    '/admin\\..\\x', '/\\evil.com', '/administrator', '/contact', 'admin', '/admin/login', '/admin/\n/x', '', null, undefined, ['/admin/x'],
  ])('rejects %j', (value) => {
    expect(safeAdminPath(value)).toBe('/admin')
  })
})

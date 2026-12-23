/* Admin URL rules. Pure, so they can be tested. */

export const ADMIN_HOME = '/admin'
export const ADMIN_LOGIN = '/admin/login'

const isWithin = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`)

/** Where to send this request, or null to let it through. */
export function adminRedirect(pathname: string, isSignedIn: boolean): string | null {
  if (isSignedIn || !isWithin(pathname, ADMIN_HOME) || isWithin(pathname, ADMIN_LOGIN)) return null
  return `${ADMIN_LOGIN}?next=${encodeURIComponent(pathname)}`
}

/** `next` when it is a plain path inside /admin, otherwise /admin. */
export function safeAdminPath(next: unknown): string {
  if (typeof next !== 'string' || /[\\\s]/.test(next)) return ADMIN_HOME
  let url: URL
  try {
    url = new URL(next, 'http://internal.invalid')
  } catch {
    return ADMIN_HOME
  }
  // Parsing resolves "..", "%2e%2e" and other origins, so anything that changed was not a plain path.
  if (url.pathname + url.search + url.hash !== next) return ADMIN_HOME
  if (url.pathname.includes('//')) return ADMIN_HOME
  if (!isWithin(url.pathname, ADMIN_HOME) || isWithin(url.pathname, ADMIN_LOGIN)) return ADMIN_HOME
  return next
}

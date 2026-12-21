/**
 * True when `target` is a call to our own API: a relative path, or an absolute
 * URL with the same origin as `baseURL` whose path is inside the base path
 * (compared at a "/" boundary, so https://api.x.com.evil.net/ never matches
 * https://api.x.com). Used before attaching the token and X-Tenant.
 */
export const isApiUrl = (target: string, baseURL: string, origin = 'http://localhost'): boolean => {
  if (!/^(?:[a-z][a-z0-9+.-]*:)?[\\/]{2}/i.test(target)) {
    // Relative to baseURL. Reject "scheme:" forms such as javascript:/data:.
    return !/^[a-z][a-z0-9+.-]*:/i.test(target)
  }

  try {
    const base = new URL(baseURL, origin)
    const url = new URL(target, base)
    if (url.origin !== base.origin) return false

    const basePath = base.pathname.replace(/\/+$/, '')
    return url.pathname === basePath || url.pathname.startsWith(`${basePath}/`)
  } catch {
    return false
  }
}

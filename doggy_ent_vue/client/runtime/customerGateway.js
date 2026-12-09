import { isAllowedCustomerRequest } from '../src/shared/utils/customerApiRoutes.js'

const FORWARDED_HEADERS = ['accept', 'content-type', 'origin', 'sec-fetch-site', 'sec-fetch-mode', 'sec-fetch-dest', 'x-checkout-recovery', 'x-order-receipt']

export function isCustomerAuthEntry(request, path) {
  return request.method === 'POST' && ['/api/customer-auth/sign-in/email', '/api/customer-auth/sign-up/email', '/api/customer-auth/sign-in/social'].includes(path)
}

export function isCustomerSessionCookie(cookie) {
  return /^(?:__Secure-)?better-auth\.(?:session_token|session_data|dont_remember)(?:\.\d+)?=/.test(cookie)
}

export function isGoogleStateCookie(cookie) {
  return /^(?:__Secure-)?better-auth\.(?:state|oauth_state)=/.test(cookie)
}

export function createCustomerGatewayPlan(request, env) {
  const url = new URL(request.url)
  const origin = request.headers.get('origin')
  const site = request.headers.get('sec-fetch-site')
  const read = request.method === 'GET' || request.method === 'HEAD'
  const googleCallback = request.method === 'GET' && url.pathname === '/api/customer-auth/callback/google'
  const externalNavigation = googleCallback && !origin && request.headers.get('sec-fetch-mode') === 'navigate'
    && request.headers.get('sec-fetch-dest') === 'document'
  if (origin && origin !== url.origin || (site === 'cross-site' || site === 'same-site') && !externalNavigation) return null
  if (!read && !origin && site !== 'same-origin') return null
  if (!isAllowedCustomerRequest(url.pathname, request.method)) return null

  let upstream
  const configured = String(env.VITE_API_BASE_URL || env.VITE_API_URL || '').trim()
  const originValue = /^[a-zA-Z0-9.-]+(?::\d+)?\/?$/.test(configured) ? `https://${configured}` : configured
  try { upstream = new URL(originValue) } catch { throw new Error('Customer connection is not configured.') }
  if (upstream.protocol !== 'https:' || upstream.username || upstream.password || upstream.pathname !== '/' || upstream.search || upstream.hash
    || ['localhost', '127.0.0.1', '[::1]'].includes(upstream.hostname) || upstream.origin === url.origin) throw new Error('Customer connection is not configured.')
  const target = new URL(upstream.origin)
  target.pathname = url.pathname
  target.search = url.search
  const headers = new Headers()
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name)
    if (value !== null) headers.set(name, value)
  }
  if (googleCallback || isCustomerAuthEntry(request, url.pathname)) {
    const userAgent = request.headers.get('user-agent')
    if (userAgent && userAgent.length <= 512) headers.set('user-agent', userAgent)
  }
  // Only the Google callback can read OAuth state; staff and hosting cookies stay at the edge.
  const cookies = (request.headers.get('cookie') || '').split(';').map(value => value.trim())
    .filter(value => isCustomerSessionCookie(value) || (googleCallback && isGoogleStateCookie(value)))
  if (cookies.length) headers.set('cookie', cookies.join('; '))
  return { target, headers }
}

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
  const appleEnabled = env.CUSTOMER_APPLE_TRANSPORT === 'true' && env.VERCEL_ENV === 'production'
    && url.origin === 'https://chaseandevie.com'
  const appleCallback = url.pathname === '/api/customer-auth/callback/apple'
  const appleStart = url.pathname.startsWith('/api/customer-auth/apple/')
  if ((appleCallback || appleStart) && (!appleEnabled || request.method !== 'POST' || url.search)) return null
  if (appleStart && (origin !== url.origin || site !== 'same-origin')) return null
  if (appleCallback && (origin !== 'https://appleid.apple.com'
    || request.headers.get('sec-fetch-mode') !== 'navigate' || request.headers.get('sec-fetch-dest') !== 'document'
    || request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded')) return null
  const externalNavigation = googleCallback && !origin && request.headers.get('sec-fetch-mode') === 'navigate'
    && request.headers.get('sec-fetch-dest') === 'document'
  if (!appleCallback && (origin && origin !== url.origin || (site === 'cross-site' || site === 'same-site') && !externalNavigation)) return null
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
  if (googleCallback || appleCallback || appleStart || isCustomerAuthEntry(request, url.pathname)) {
    const userAgent = request.headers.get('user-agent')
    if (userAgent && userAgent.length <= 512) headers.set('user-agent', userAgent)
  }
  // Keep Apple and Google state separate. Apple never receives shop session cookies.
  const cookies = (request.headers.get('cookie') || '').split(';').map(value => value.trim())
    .filter(value => appleCallback ? value.startsWith('__Host-shop-apple-state=') :
      isCustomerSessionCookie(value) || (googleCallback && isGoogleStateCookie(value)))
  if (appleCallback) {
    if (cookies.length !== 1) return null
    cookies[0] = cookies[0].replace('__Host-shop-apple-state=', '__Secure-better-auth.state=')
    headers.set('origin', url.origin)
  }
  if (cookies.length) headers.set('cookie', cookies.join('; '))
  const apple = appleEnabled && (appleStart || appleCallback || url.pathname === '/api/customer-auth/readiness')
  return { target, headers, ...(apple && { apple: appleCallback ? 'callback' : appleStart ? 'start' : 'readiness' }) }
}

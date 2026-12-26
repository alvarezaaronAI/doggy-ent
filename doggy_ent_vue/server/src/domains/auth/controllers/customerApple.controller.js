import { getAuthBaseURL } from '../../../config/env.js'
import { findAppleOwner } from '../repositories/customerApple.repository.js'
import { appleInternal, appleShop } from '../utils/customerApple.js'
import { CUSTOMER_AUTH_COUNTRY_HEADER, CUSTOMER_AUTH_RATE_IP_HEADER } from '../utils/customerAuthLocation.js'

const complete = appleShop + '/account/sign-in?apple=complete'
const linked = appleShop + '/account/profile?apple=connected'
const failed = appleShop + '/account/sign-in?apple=not-completed'
const notLinked = appleShop + '/account/profile?apple=not-connected'

export async function hasAppleBinding(userId) {
  return Boolean((await findAppleOwner(userId))?.accounts.length)
}

export function appleRequest(source, action, form) {
  const headers = new Headers({ [appleInternal]: action })
  for (const name of ['user-agent', 'cookie', CUSTOMER_AUTH_RATE_IP_HEADER, CUSTOMER_AUTH_COUNTRY_HEADER]) {
    if (source[name]) headers.set(name, source[name])
  }
  const base = new URL('/api/customer-auth/', getAuthBaseURL())
  if (action === 'callback') {
    // Convert form_post to Better Auth's GET in memory only. No codes, Apple
    // profile JSON, ID tokens or state in browser history or HTTP access logs.
    if (form?.error || ![form?.state, form?.code].every(value => typeof value === 'string' && value.length && value.length <= 2048)) return null
    const callback = new URL('callback/apple', base)
    callback.search = new URLSearchParams({ state: form.state, code: form.code })
    return new Request(callback, { headers })
  }
  const linking = action === 'link'
  headers.set('origin', appleShop)
  headers.set('content-type', 'application/json')
  return new Request(new URL(linking ? 'link-social' : 'sign-in/social', base), {
    method: 'POST', headers, body: JSON.stringify({
      provider: 'apple', disableRedirect: true, callbackURL: linking ? linked : complete,
      errorCallbackURL: linking ? notLinked : failed,
    }),
  })
}

export function appleReturn(response) {
  const location = response?.headers.get('location') || ''
  const success = [302, 303].includes(response?.status) && [complete, linked].includes(location)
  const headers = new Headers({
    'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
    Location: success ? location : location.startsWith(notLinked) ? notLinked : failed,
  })
  if (success && location === complete) {
    for (const cookie of response.headers.getSetCookie()) {
      if (/^__Secure-better-auth\.session_token=/.test(cookie)) headers.append('set-cookie', cookie)
    }
  }
  return new Response(null, { status: 303, headers })
}

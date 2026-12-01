import { chooseCustomerStorefrontOrigin } from '../../../config/env.js'

const resetPath = '/account/reset-password'

export function customerPasswordResetLink(token, betterAuthUrl, requestOrigin) {
  if (typeof token !== 'string' || !/^[\w-]{1,256}$/.test(token)) throw new Error('Invalid password reset proof.')
  const url = new URL(resetPath, chooseCustomerStorefrontOrigin(requestOrigin))
  const callback = new URL(betterAuthUrl).searchParams.get('callbackURL')
  if (callback) {
    const candidate = URL.parse(callback, url.origin)
    // The callback is only a checkout hint. It never selects the email's host.
    if (candidate?.pathname === resetPath && !callback.startsWith('//') && !candidate.username && !candidate.password
      && candidate.origin === url.origin
      && candidate.searchParams.get('redirect') === '/checkout') url.searchParams.set('redirect', '/checkout')
  }
  url.hash = new URLSearchParams({ token }).toString()
  return url.href
}

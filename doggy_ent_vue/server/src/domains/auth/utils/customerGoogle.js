import { APIError } from 'better-auth/api'
import { getTrustedAuthOrigins } from '../../../config/env.js'

export function getCustomerGoogleConfig(env = process.env, trustedOrigins = getTrustedAuthOrigins()) {
  const value = env.CUSTOMER_GOOGLE_ORIGIN?.trim()
  const clientId = env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim()
  if (!value || !clientId || !clientSecret) return null
  try {
    const url = new URL(value)
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (value !== url.origin || !trustedOrigins.includes(value)
      || !(url.protocol === 'https:' || (url.protocol === 'http:' && loopback && env.NODE_ENV !== 'production'))) return null
    return { origin: value, clientId, clientSecret, redirectURI: value + '/api/customer-auth/callback/google' }
  } catch { return null }
}

export function googleReturnUrl(origin, outcome, target) {
  const url = new URL('/account/sign-in', origin)
  url.searchParams.set('google', outcome)
  if (typeof target === 'string' && target.length <= 1024 && target.startsWith('/') && !target.startsWith('//')
    && !/[\\\s]/.test(target)) {
    const destination = new URL(target, origin)
    if (destination.origin === origin && !/^\/(?:api|admin|account\/(?:sign-in|create|forgot-password|reset-password|verify-email))(?:\/|$)/i.test(destination.pathname)) {
      url.searchParams.set('redirect', destination.pathname + destination.search + destination.hash)
    }
  }
  return url.href
}

export function guardGoogleStart(ctx, configuration) {
  const { body, headers } = ctx
  if (!configuration || headers?.get('origin') !== configuration.origin
    || headers?.get('sec-fetch-site') === 'cross-site') throw new APIError('NOT_FOUND')
  if (body?.provider !== 'google' || body.disableRedirect !== true
    || Object.keys(body).some(key => !['provider', 'disableRedirect', 'callbackURL'].includes(key))) {
    throw new APIError('BAD_REQUEST')
  }
  const target = body.callbackURL
  body.callbackURL = googleReturnUrl(configuration.origin, 'complete', target)
  body.errorCallbackURL = googleReturnUrl(configuration.origin, 'not-completed', target)
}

export function withoutGoogleTokens(account) {
  if (account.providerId !== 'google') return
  return { data: { ...account, accessToken: null, refreshToken: null, idToken: null, accessTokenExpiresAt: null, refreshTokenExpiresAt: null } }
}

export function googleOwnsEmail(profile, email) {
  if (profile?.email_verified !== true || !email) return false
  const domain = email.toLowerCase().split('@').at(-1)
  // The shop uses verified email for guest order ownership. Do not rely on a historical external mailbox check.
  return domain === 'gmail.com' || domain === profile.hd?.toLowerCase()
}

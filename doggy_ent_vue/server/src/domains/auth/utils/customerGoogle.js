import { isIP } from 'node:net'
import { APIError } from 'better-auth/api'
import { getTrustedAuthOrigins } from '../../../config/env.js'

export const CUSTOMER_GOOGLE_PILOT_HEADER = 'x-shop-verified-google-pilot'
const MAX_PILOT_WINDOW_MS = 2 * 60 * 60 * 1000
const PUBLIC_GOOGLE_ORIGIN = 'https://chaseandevie.com'

function normalizedIp(value) {
  if (typeof value !== 'string' || value.includes('%')) return null
  const type = isIP(value)
  if (type === 4) return value
  return type === 6 ? new URL(`http://[${value}]`).hostname : null
}

export function getCustomerGoogleConfig(env = process.env, trustedOrigins = getTrustedAuthOrigins()) {
  const value = env.CUSTOMER_GOOGLE_ORIGIN?.trim()
  const clientId = env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim()
  const production = env.NODE_ENV === 'production' || env.RAILWAY_ENVIRONMENT_NAME === 'production'
  const publicAccess = production && env.CUSTOMER_GOOGLE_MODE === 'public'
  const pilot = production && !publicAccess
  const pilotEmail = env.CUSTOMER_GOOGLE_PILOT_EMAIL?.trim().toLowerCase()
  const pilotIp = normalizedIp(env.CUSTOMER_GOOGLE_PILOT_IP?.trim())
  const pilotUntil = env.CUSTOMER_GOOGLE_PILOT_UNTIL ?? ''
  const expiresAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(pilotUntil) ? Date.parse(pilotUntil) : NaN
  const remaining = expiresAt - Date.now()
  if (pilot && (env.CUSTOMER_GOOGLE_MODE !== 'pilot' || !pilotIp || !/^[a-z0-9.]+@gmail\.com$/.test(pilotEmail ?? '')
    || !(remaining > 0 && remaining <= MAX_PILOT_WINDOW_MS))) return null
  if (publicAccess && (value !== PUBLIC_GOOGLE_ORIGIN || pilotEmail || env.CUSTOMER_GOOGLE_PILOT_IP?.trim()
    || pilotUntil.trim())) return null
  if (!value || !clientId || !clientSecret) return null
  try {
    const url = new URL(value)
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (value !== url.origin || !trustedOrigins.includes(value)
      || !(url.protocol === 'https:' || (url.protocol === 'http:' && loopback && env.NODE_ENV !== 'production'))) return null
    return { origin: value, clientId, clientSecret, redirectURI: value + '/api/customer-auth/callback/google',
      ...(pilot && { pilot: { email: pilotEmail, ip: pilotIp, expiresAt } }),
      ...(publicAccess && { publicAccess }),
    }
  } catch { return null }
}

export function isGoogleGatewayAllowed(configuration, origin, address) {
  const ip = normalizedIp(address)
  if (!configuration || origin !== configuration.origin || !ip) return false
  return configuration.publicAccess === true || Boolean(configuration.pilot
    && Date.now() < configuration.pilot.expiresAt && ip === configuration.pilot.ip)
}

export function allowsGoogleRequest(configuration, admitted) {
  if (!configuration) return false
  if (configuration.publicAccess) return admitted === '1'
  return !configuration.pilot || (admitted === '1' && Date.now() < configuration.pilot.expiresAt)
}

export function matchesGooglePilotAccount(configuration, email, profile) {
  return typeof profile?.sub === 'string' && profile.sub.trim().length > 0
    && (!configuration?.pilot || email?.trim().toLowerCase() === configuration.pilot.email)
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
  if (!allowsGoogleRequest(configuration, headers?.get(CUSTOMER_GOOGLE_PILOT_HEADER))
    || headers?.get('origin') !== configuration.origin
    || headers?.get('sec-fetch-site') === 'cross-site') throw new APIError('NOT_FOUND')
  if (body?.provider !== 'google' || body.disableRedirect !== true
    || Object.keys(body).some(key => !['provider', 'disableRedirect', 'callbackURL'].includes(key))) {
    throw new APIError('BAD_REQUEST')
  }
  const target = body.callbackURL
  body.callbackURL = googleReturnUrl(configuration.origin, 'complete', target)
  body.errorCallbackURL = googleReturnUrl(configuration.origin, 'not-completed', target)
}

export function withoutSocialTokens(account) {
  if (!['google', 'apple'].includes(account.providerId)) return
  return { data: { ...account, accessToken: null, refreshToken: null, idToken: null, accessTokenExpiresAt: null, refreshTokenExpiresAt: null } }
}

export function googleOwnsEmail(profile, email) {
  if (profile?.email_verified !== true || !email) return false
  const domain = email.toLowerCase().split('@').at(-1)
  // The shop uses verified email for guest order ownership. Do not rely on a historical external mailbox check.
  return domain === 'gmail.com' || domain === profile.hd?.toLowerCase()
}

import { chooseCustomerStorefrontOrigin } from '../../../config/env.js'

export function readCustomerVerificationStart(value = process.env.CUSTOMER_VERIFICATION_REQUIRED_FROM) {
  if (!value) return null
  const start = new Date(value)
  if (Number.isNaN(start.getTime()) || start.toISOString() !== value || start.getTime() > Date.now()) {
    throw new Error('CUSTOMER_VERIFICATION_REQUIRED_FROM must be a current or past UTC ISO timestamp.')
  }
  return start
}

export const customerVerificationStart = readCustomerVerificationStart()

export function requiresCustomerEmailVerification(user, start = customerVerificationStart) {
  return Boolean(start) && user?.role === 'CUSTOMER' && user.emailVerified !== true
    && new Date(user.createdAt).getTime() >= start.getTime()
}

export function isCustomerVerificationToken(token) {
  return typeof token === 'string' && token.length <= 2048 && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)
}

export function checkoutVerificationCallback(value) {
  return typeof value === 'string' && /^(?:\/checkout)(?:#draft=[\da-f]{64})?$/.test(value) ? value : undefined
}

export function customerVerificationLink(token, betterAuthUrl, requestOrigin) {
  if (!isCustomerVerificationToken(token)) throw new Error('Invalid email verification proof.')
  const url = new URL('/account/verify-email', chooseCustomerStorefrontOrigin(requestOrigin))
  const fragment = new URLSearchParams({ token })
  if (betterAuthUrl) {
    const callback = checkoutVerificationCallback(new URL(betterAuthUrl).searchParams.get('callbackURL'))
    if (callback) {
      url.searchParams.set('next', 'checkout')
      if (callback.includes('#')) fragment.set('draft', callback.split('=')[1])
    }
  }
  // Keep proofs and draft keys out of HTTP URLs, access logs and referrers.
  url.hash = fragment.toString()
  return url.href
}

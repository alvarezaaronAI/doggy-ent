import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { CUSTOMER_AUTH_RATE_IP_HEADER } from '../../../domains/auth/utils/customerAuthLocation.js'

export function createRateLimiter({
  max,
  message,
  windowMs,
  keyGenerator,
}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    ...(keyGenerator ? { keyGenerator } : {}),
    message: {
      message,
    },
  })
}

export const checkoutRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 80,
  message: 'Too many checkout requests. Please try again shortly.',
})

export const adminLoginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Please try again later.',
})

export const paymentRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many payment attempts. Please try again shortly.',
})

const accountRateLimit = {
  windowMs: 15 * 60 * 1000,
  max: 80,
  message: 'Too many account requests. Please try again shortly.',
}

export const customerAuthRateLimiter = createRateLimiter(accountRateLimit)

export function createStorefrontAuthRateLimiter(options = {}) {
  return createRateLimiter({
    ...accountRateLimit,
    ...options,
    keyGenerator: req => ipKeyGenerator(req.headers[CUSTOMER_AUTH_RATE_IP_HEADER] || req.ip || req.socket.remoteAddress || ''),
  })
}

export const issueRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many support requests. Please try again shortly.',
})

export const webhookRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many webhook requests.',
})

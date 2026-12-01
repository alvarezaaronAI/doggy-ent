import { customerAuth } from '../services/customerAuth.service.js'
import { hasCustomerVerificationSender } from '../../emails/services/emailProvider.service.js'
import { checkoutVerificationCallback, customerVerificationStart, isCustomerVerificationToken } from '../utils/customerVerification.js'
import { logOperationalFailure } from '../../../shared/utils/operationalLog.js'
import { chooseCustomerStorefrontOrigin, getAuthBaseURL } from '../../../config/env.js'

const unavailable = 'Verification email is unavailable right now. Please try later.'
const invalidLink = 'This verification link is invalid or expired.'

export function requireCustomerSignupDelivery(_req, res, next) {
  if (!customerVerificationStart || hasCustomerVerificationSender()) return next()
  return res.set('Cache-Control', 'no-store').status(503).json({ message: unavailable })
}

export function resendCustomerVerification(req, res) {
  res.set('Cache-Control', 'no-store')
  if (!customerVerificationStart || !hasCustomerVerificationSender()) return res.status(503).json({ message: unavailable })
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address.' })
  }
  // Return the same HTTP result even when no account exists or a send is held.
  const origin = chooseCustomerStorefrontOrigin(req.get('Origin'))
  void customerAuth.api.sendVerificationEmail({
    // Re-enter Better Auth with the selected origin only, not the caller's cookies or forwarding headers.
    request: new Request(`${getAuthBaseURL()}/api/customer-auth/send-verification-email`, {
      method: 'POST', headers: { Origin: origin },
    }),
    asResponse: false,
    body: { email, callbackURL: checkoutVerificationCallback(req.body?.callbackURL) },
  })
    .catch(error => logOperationalFailure('CUSTOMER_VERIFICATION_RESEND_FAILED', error))
  return res.status(202).json({ accepted: true })
}

export async function confirmCustomerVerification(req, res) {
  res.set('Cache-Control', 'no-store')
  const token = req.body?.token
  if (!isCustomerVerificationToken(token)) return res.status(400).json({ message: invalidLink })
  try {
    // Do not pass client-supplied redirects or cookies to the verifier.
    const result = await customerAuth.api.verifyEmail({ query: { token } })
    if (result?.status !== true) return res.status(400).json({ message: invalidLink })
    return res.json({ verified: true })
  } catch (error) {
    if ([400, 401, 403, 404, 422].includes(error?.statusCode)) return res.status(400).json({ message: invalidLink })
    logOperationalFailure('CUSTOMER_VERIFICATION_CONFIRM_FAILED', error)
    return res.status(503).json({ message: 'We could not verify your email right now. Please try again.' })
  }
}

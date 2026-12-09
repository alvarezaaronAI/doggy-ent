import { getCustomerRecoveryReadiness } from '../services/customerRecovery.service.js'
import { allowsGooglePilotRequest, CUSTOMER_GOOGLE_PILOT_HEADER, getCustomerGoogleConfig } from '../utils/customerGoogle.js'

export function getCustomerRecoveryReadinessController(req, res) {
  res.set('Cache-Control', 'no-store')
  const readiness = getCustomerRecoveryReadiness()
  const google = getCustomerGoogleConfig()
  return res.json(allowsGooglePilotRequest(google, req.headers?.[CUSTOMER_GOOGLE_PILOT_HEADER])
    ? { ...readiness, googleSignInOrigin: google.origin } : readiness)
}

export function requireCustomerResetDelivery(_req, res, next) {
  res.set('Cache-Control', 'no-store')
  if (!getCustomerRecoveryReadiness().passwordResetAvailable) {
    return res.status(503).json({ message: 'Password reset email is not available right now. Please contact us for help.' })
  }
  return next()
}

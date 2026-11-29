import { json, Router } from 'express'
import { getCustomerRecoveryReadinessController, requireCustomerResetDelivery } from '../controllers/customerRecovery.controller.js'
import { confirmCustomerVerification, requireCustomerSignupDelivery, resendCustomerVerification } from '../controllers/customerVerification.controller.js'
const router = Router()
router.get('/readiness', getCustomerRecoveryReadinessController)
router.post('/request-password-reset', requireCustomerResetDelivery)
router.post('/sign-up/email', requireCustomerSignupDelivery)
router.post('/send-verification-email', json({ limit: '4kb' }), resendCustomerVerification)
router.post('/confirm-email', json({ limit: '4kb' }), confirmCustomerVerification)
export default router

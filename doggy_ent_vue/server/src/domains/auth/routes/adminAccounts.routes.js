import { Router } from 'express'
import { requireAdminAuth } from '../../../app/middleware/auth/requireAdminAuth.js'
import { requireAdminGateway } from '../../../app/middleware/auth/requireAdminGateway.js'
import { createRateLimiter } from '../../../app/middleware/security/rateLimit.middleware.js'
import { getTrustedAuthOrigins } from '../../../config/env.js'
import { directory, invite, revoke, accept } from '../controllers/adminAccounts.controller.js'

const router = Router()
const limit = { max: 8, windowMs: 15 * 60 * 1000, message: 'Too many attempts. Try again in 15 minutes.' }
const confirmLimit = createRateLimiter({ ...limit, keyGenerator: req => req.admin.id })

function staffRequest(req, res, next) {
  res.set('Cache-Control', 'no-store')
  if ((process.env.NODE_ENV === 'production' && process.env.ADMIN_GATEWAY_REQUIRED !== 'true')
    || req.originalUrl.includes('?') || (req.method === 'POST' && !getTrustedAuthOrigins().includes(req.get('origin')))) {
    return res.status(403).json({ success: false, message: 'Use the private Admin site.' })
  }
  if (req.method === 'POST' && !req.is('application/json')) {
    return res.status(415).json({ success: false, message: 'JSON required.' })
  }
  next()
}

router.get('/api/admin/accounts', staffRequest, requireAdminAuth, directory)
router.post('/api/admin/accounts/invitations', staffRequest, requireAdminAuth, confirmLimit, invite)
router.post('/api/admin/accounts/invitations/revoke', staffRequest, requireAdminAuth, revoke)
router.post('/api/auth/accept-invitation', staffRequest, requireAdminGateway, createRateLimiter(limit), accept)
export default router

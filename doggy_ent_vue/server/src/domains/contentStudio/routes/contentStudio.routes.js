import { Router, json, raw } from 'express'
import { requireAdminAuth } from '../../../app/middleware/auth/requireAdminAuth.js'
import { requireAdminGateway } from '../../../app/middleware/auth/requireAdminGateway.js'
import { createRateLimiter } from '../../../app/middleware/security/rateLimit.middleware.js'
import { IMAGE_UPLOAD_TYPES } from '../../storefront/content/mediaRules.js'
import {
  collection, image, issue, prepareReview, prepareWrite, requireContentInvite, review, revoke, save,
} from '../controllers/contentStudio.controller.js'
import { MAX_IMAGE_BYTES } from '../validators/contentStudio.validator.js'

export const ADMIN_CONTENT_STUDIO_PATH = '/api/admin/content-studio'
export const PARTNER_CONTENT_STUDIO_PATH = '/api/content-studio'
export const contentStudioPaths = [ADMIN_CONTENT_STUDIO_PATH, PARTNER_CONTENT_STUDIO_PATH]

export function contentStudioNoStore(_req, res, next) {
  res.set('Cache-Control', 'private, no-store')
  next()
}

function studioLimiter(max) {
  return createRateLimiter({ windowMs: 15 * 60 * 1000, max, message: 'Too many Content Studio requests. Please try again shortly.' })
}

const requestBody = json({ limit: '64kb', inflate: false })
const uploadBody = raw({ type: IMAGE_UPLOAD_TYPES, limit: MAX_IMAGE_BYTES, inflate: false })

function studioRouter(admin) {
  const router = Router()
  const imageLimit = studioLimiter(20)
  // Keep revocation available even after the read or issuance budget runs out.
  if (admin) router.delete('/invite', requireAdminAuth, studioLimiter(20), revoke)
  router.use(studioLimiter(300))
  if (admin) {
    router.use(requireAdminAuth)
    router.post('/invite', studioLimiter(20), issue)
    router.post('/:id/review', studioLimiter(120), prepareReview, requestBody, review)
  } else {
    router.use(requireAdminGateway, requireContentInvite)
  }
  router.get('/', collection)
  router.get('/:id/image', image)
  router.put('/:id', prepareWrite, (req, res, next) => {
    if (req.contentWrite.kind === 'text') return requestBody(req, res, next)
    return imageLimit(req, res, error => error ? next(error) : uploadBody(req, res, next))
  }, save)
  router.use((_req, res) => res.status(404).json({ message: 'Content Studio endpoint not found.' }))
  router.use((error, _req, res, next) => {
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Content Studio request is too large.' })
    if (['encoding.unsupported', 'charset.unsupported'].includes(error.type)) {
      return res.status(415).json({ message: 'Unsupported Content Studio request encoding.' })
    }
    if (error.status === 400 || error instanceof URIError) {
      return res.status(400).json({ message: 'Invalid Content Studio request.' })
    }
    return next(error)
  })
  return router
}

export const adminContentStudioRoutes = studioRouter(true)
export const partnerContentStudioRoutes = studioRouter(false)

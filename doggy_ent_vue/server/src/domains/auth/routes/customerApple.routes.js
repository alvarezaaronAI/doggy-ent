import { Router, urlencoded } from 'express'
import { setResponse } from 'better-call/node'
import { fromNodeHeaders } from 'better-auth/node'
import { appleShop, eligibleForApple, recentAppleSession } from '../utils/customerApple.js'
import { appleRequest, appleReturn, hasAppleBinding } from '../controllers/customerApple.controller.js'

export function createAppleRoutes(auth) {
  const router = Router()
  const session = req => auth.api.getSession({ headers: fromNodeHeaders(req.headers), query: { disableCookieCache: true } })
  router.get('/readiness', async (req, res, next) => {
    if (req.appleGateway) {
      const current = req.headers.cookie ? await session(req) : null
      res.locals.apple = { appleSignInOrigin: appleShop,
        appleLinked: eligibleForApple(current?.user) && await hasAppleBinding(current.user.id) }
    }
    next()
  })
  function admitted(req, res, next) {
    res.set('Cache-Control', 'private, no-store')
    if (!req.appleGateway || req.headers.origin !== appleShop || req.originalUrl.includes('?')) {
      return res.status(404).json({ message: 'Not available.' })
    }
    next()
  }
  router.post(['/apple/sign-in', '/apple/link'], admitted, async (req, res) => {
    const linking = req.path === '/apple/link'
    if (linking && !recentAppleSession(await session(req))) {
      return res.status(403).json({ message: 'Sign in again before connecting Apple.' })
    }
    // Never pass through arbitrary provider, token, scope or return URL inputs.
    const response = await auth.handler(appleRequest(req.headers, linking ? 'link' : 'sign-in'))
    return setResponse(res, response)
  })
  router.post('/callback/apple', admitted, urlencoded({ extended: false, limit: '16kb', parameterLimit: 12 }), async (req, res) => {
    const request = appleRequest(req.headers, 'callback', req.body)
    const response = request ? await auth.handler(request) : null
    return setResponse(res, appleReturn(response))
  })
  return router
}

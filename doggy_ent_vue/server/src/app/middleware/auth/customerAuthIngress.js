import { isIP } from 'node:net'
import { appleInternal, appleShop, getAppleConfig } from '../../../domains/auth/utils/customerApple.js'
import {
  createCustomerAuthGatewayVerifier,
  CUSTOMER_AUTH_COUNTRY_HEADER,
  CUSTOMER_AUTH_RATE_IP_HEADER,
} from '../../../domains/auth/utils/customerAuthLocation.js'
import {
  CUSTOMER_GOOGLE_PILOT_HEADER,
  getCustomerGoogleConfig,
  isGoogleGatewayAllowed,
} from '../../../domains/auth/utils/customerGoogle.js'

export function createCustomerAuthIngress(
  verifyGateway = createCustomerAuthGatewayVerifier(process.env.CUSTOMER_AUTH_LOCATION_VERCEL_IDENTITY),
  google = getCustomerGoogleConfig(),
  apple = getAppleConfig(),
) {
  return async function customerAuthIngress(req, _res, next) {
    const { headers } = req
    const address = headers['x-shop-auth-client-ip']
    const country = headers['x-shop-auth-country']
    const proof = headers['x-shop-auth-country-proof']
    const pilotOrigin = headers['x-shop-google-pilot-origin']
    const publicOrigin = headers['x-shop-google-public-origin']
    const appleEntry = apple && headers['x-shop-apple-origin'] === appleShop && (
      (req.method === 'GET' && req.path === '/readiness') ||
      (req.method === 'POST' && ['/apple/link', '/apple/sign-in', '/callback/apple'].includes(req.path))
    )
    delete headers[appleInternal]
    delete headers['x-shop-apple-origin']
    // Never let a request create its own trusted headers or expose the proof to Better Auth.
    delete headers[CUSTOMER_AUTH_RATE_IP_HEADER]
    delete headers[CUSTOMER_AUTH_COUNTRY_HEADER]
    delete headers['x-shop-auth-client-ip']
    delete headers['x-shop-auth-country']
    delete headers['x-shop-auth-country-proof']
    delete headers['x-shop-google-pilot-origin']
    delete headers['x-shop-google-public-origin']
    delete headers[CUSTOMER_GOOGLE_PILOT_HEADER]

    const authEntry = req.method === 'POST' && ['/sign-in/email', '/sign-up/email', '/sign-in/social'].includes(req.path)
    const googleEntry = Boolean((google?.pilot || google?.publicAccess) && (
      req.method === 'GET' && ['/readiness', '/callback/google'].includes(req.path)
      || req.method === 'POST' && req.path === '/sign-in/social'
    ))
    const verified = (authEntry || googleEntry || appleEntry) && typeof address === 'string' && isIP(address) && await verifyGateway(proof)
    req.appleGateway = Boolean(verified && appleEntry)
    const googleOrigin = pilotOrigin && publicOrigin ? null : google?.publicAccess ? publicOrigin : pilotOrigin
    if (googleEntry && verified && isGoogleGatewayAllowed(google, googleOrigin, address)) {
      headers[CUSTOMER_GOOGLE_PILOT_HEADER] = '1'
    }
    if ((authEntry || appleEntry) && verified) {
      headers[CUSTOMER_AUTH_RATE_IP_HEADER] = address
      if (typeof country === 'string') headers[CUSTOMER_AUTH_COUNTRY_HEADER] = country
    } else {
      // Preserve Express's existing Railway/direct ingress fallback.
      const peer = req.ip || req.socket.remoteAddress
      if (typeof peer === 'string' && isIP(peer)) headers[CUSTOMER_AUTH_RATE_IP_HEADER] = peer
    }
    next()
  }
}

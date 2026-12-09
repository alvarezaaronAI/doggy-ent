import { isIP } from 'node:net'
import {
  createCustomerAuthGatewayVerifier,
  CUSTOMER_AUTH_COUNTRY_HEADER,
  CUSTOMER_AUTH_RATE_IP_HEADER,
} from '../../../domains/auth/utils/customerAuthLocation.js'

export function createCustomerAuthIngress(verifyGateway = createCustomerAuthGatewayVerifier(process.env.CUSTOMER_AUTH_LOCATION_VERCEL_IDENTITY)) {
  return async function customerAuthIngress(req, _res, next) {
    const { headers } = req
    const address = headers['x-shop-auth-client-ip']
    const country = headers['x-shop-auth-country']
    const proof = headers['x-shop-auth-country-proof']
    // Never let a request create its own trusted headers or expose the proof to Better Auth.
    delete headers[CUSTOMER_AUTH_RATE_IP_HEADER]
    delete headers[CUSTOMER_AUTH_COUNTRY_HEADER]
    delete headers['x-shop-auth-client-ip']
    delete headers['x-shop-auth-country']
    delete headers['x-shop-auth-country-proof']

    const authEntry = req.method === 'POST' && ['/sign-in/email', '/sign-up/email', '/sign-in/social'].includes(req.path)
    if (authEntry && typeof address === 'string' && isIP(address) && await verifyGateway(proof)) {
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

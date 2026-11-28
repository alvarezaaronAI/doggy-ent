import { isIP } from 'node:net'
import { ipAddress, rewrite } from '@vercel/functions'
import { getVercelOidcTokenSync } from '@vercel/oidc'
import { createCustomerGatewayPlan, isCustomerAuthEntry, isCustomerSessionCookie } from './runtime/customerGateway.js'

function getGatewayProof(request, plan) {
  if (process.env.CUSTOMER_AUTH_LOCATION_ENABLED !== 'true'
    || process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production'
    || !isCustomerAuthEntry(request, plan.target.pathname)) return
  const clientIp = ipAddress(request)
  if (!isIP(clientIp ?? '')) return
  try {
    const proof = getVercelOidcTokenSync()
    if (!/^[\w.-]{20,4096}$/.test(proof)) return
    const hint = request.headers.get('x-vercel-ip-country')
    const country = hint !== 'XX' && hint !== 'ZZ' && /^[A-Z]{2}$/.test(hint ?? '') ? hint : null
    return { clientIp, country, proof }
  } catch {
    // Login still works if Vercel identity or geolocation is unavailable.
  }
}

function unavailable() {
  return Response.json({ success: false, message: 'Your account connection is temporarily unavailable. Please try again.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } })
}

async function forwardVerifiedAuth(request, plan, { clientIp, country, proof }) {
  try {
    // Keep the workload credential out of Vercel rewrite/response headers.
    const headers = new Headers(plan.headers)
    if (country) headers.set('x-shop-auth-country', country)
    headers.set('x-shop-auth-client-ip', clientIp)
    headers.set('x-shop-auth-country-proof', proof)
    const upstream = await fetch(plan.target, {
      method: 'POST', headers, body: request.body, duplex: 'half',
      redirect: 'manual', signal: AbortSignal.timeout(20000),
    })
    if (upstream.status >= 300 && upstream.status < 400) return unavailable()
    const responseHeaders = new Headers({ 'Cache-Control': 'private, no-store' })
    for (const name of ['content-type', 'retry-after']) {
      const value = upstream.headers.get(name)
      if (value) responseHeaders.set(name, value)
    }
    for (const cookie of upstream.headers.getSetCookie()) {
      if (isCustomerSessionCookie(cookie)) responseHeaders.append('set-cookie', cookie)
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
  } catch {
    // Do not retry a signup or sign-in that may already have reached Railway.
    return unavailable()
  }
}

export default function proxy(request) {
  try {
    const plan = createCustomerGatewayPlan(request, process.env)
    if (!plan) return Response.json({ success: false, message: 'API endpoint not found.' }, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
    const gatewayProof = getGatewayProof(request, plan)
    if (gatewayProof) return forwardVerifiedAuth(request, plan, gatewayProof)
    const response = rewrite(plan.target, { request: { headers: plan.headers } })
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  } catch {
    return unavailable()
  }
}

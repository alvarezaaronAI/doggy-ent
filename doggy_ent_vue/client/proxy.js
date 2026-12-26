import { isIP } from 'node:net'
import { ipAddress, rewrite } from '@vercel/functions'
import { getVercelOidcTokenSync } from '@vercel/oidc'
import { createCustomerGatewayPlan, isCustomerAuthEntry, isCustomerSessionCookie, isGoogleStateCookie } from './runtime/customerGateway.js'

function googleGatewayAssertion(request, path) {
  const pilot = process.env.CUSTOMER_GOOGLE_PILOT_TRANSPORT === 'true'
  const publicAccess = process.env.CUSTOMER_GOOGLE_PUBLIC_TRANSPORT === 'true'
  if (pilot === publicAccess) return null
  const origin = new URL(request.url).origin
  if (origin !== 'https://chaseandevie.com') return null
  const allowed = request.method === 'GET' && [
    '/api/customer-auth/readiness', '/api/customer-auth/callback/google',
  ].includes(path) || request.method === 'POST' && path === '/api/customer-auth/sign-in/social'
  return allowed ? { origin, header: publicAccess ? 'x-shop-google-public-origin' : 'x-shop-google-pilot-origin' } : null
}

function getGatewayProof(request, plan) {
  if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production') return
  const google = googleGatewayAssertion(request, plan.target.pathname)
  const location = process.env.CUSTOMER_AUTH_LOCATION_ENABLED === 'true'
    && isCustomerAuthEntry(request, plan.target.pathname)
  if (!google && !location && !plan.apple) return
  const clientIp = ipAddress(request)
  if (!isIP(clientIp ?? '')) return
  try {
    const proof = getVercelOidcTokenSync()
    if (!/^[\w.-]{20,4096}$/.test(proof)) return
    const hint = location ? request.headers.get('x-vercel-ip-country') : null
    const country = hint !== 'XX' && hint !== 'ZZ' && /^[A-Z]{2}$/.test(hint ?? '') ? hint : null
    return { clientIp, country, proof, google, apple: plan.apple }
  } catch {
    // Login still works if Vercel identity or geolocation is unavailable.
  }
}

function unavailable() {
  return Response.json({ success: false, message: 'Your account connection is temporarily unavailable. Please try again.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } })
}

function googleCallbackResponse(request, upstream) {
  const origin = new URL(request.url).origin
  const result = new URL('/account/sign-in?google=not-completed', origin)
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' })
  if (upstream?.status >= 300 && upstream.status < 400) {
    const location = new URL(upstream.headers.get('location') || '/', origin)
    if (location.origin === origin && location.pathname === result.pathname) {
      result.searchParams.set('google', location.searchParams.get('google') === 'complete' ? 'complete' : 'not-completed')
      if (location.searchParams.has('redirect')) result.searchParams.set('redirect', location.searchParams.get('redirect'))
      for (const cookie of upstream.headers.getSetCookie()) {
        if (isCustomerSessionCookie(cookie) || isGoogleStateCookie(cookie)) headers.append('set-cookie', cookie)
      }
    }
  }
  headers.set('Location', result.href)
  return new Response(null, { status: 303, headers })
}

function appleCallbackResponse(upstream) {
  const origin = 'https://chaseandevie.com'
  const location = upstream?.status === 303 && upstream.headers.get('location')
  const valid = ['/account/sign-in?apple=complete', '/account/profile?apple=connected', '/account/profile?apple=not-connected']
    .some(path => location === origin + path)
  const headers = new Headers({
    'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
    Location: valid ? location : origin + '/account/sign-in?apple=not-completed',
    'Set-Cookie': '__Host-shop-apple-state=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=None',
  })
  if (valid && location === origin + '/account/sign-in?apple=complete') {
    for (const cookie of upstream.headers.getSetCookie()) if (isCustomerSessionCookie(cookie)) headers.append('set-cookie', cookie)
  }
  return new Response(null, { status: 303, headers })
}

async function forwardAuth(request, plan, gatewayProof, google) {
  try {
    const headers = new Headers(plan.headers)
    if (gatewayProof) {
      // Keep the workload credential out of Vercel rewrite/response headers.
      if (gatewayProof.country) headers.set('x-shop-auth-country', gatewayProof.country)
      if (gatewayProof.google) headers.set(gatewayProof.google.header, gatewayProof.google.origin)
      if (gatewayProof.apple) headers.set('x-shop-apple-origin', new URL(request.url).origin)
      headers.set('x-shop-auth-client-ip', gatewayProof.clientIp)
      headers.set('x-shop-auth-country-proof', gatewayProof.proof)
    }
    const upstream = await fetch(plan.target, {
      method: request.method, headers, ...(request.method === 'POST' && { body: request.body, duplex: 'half' }),
      redirect: 'manual', signal: AbortSignal.timeout(20000),
    })
    if (google === 'callback') return googleCallbackResponse(request, upstream)
    if (plan.apple === 'callback') return appleCallbackResponse(upstream)
    const responseHeaders = new Headers({ 'Cache-Control': 'private, no-store' })
    for (const cookie of upstream.headers.getSetCookie()) {
      if (plan.apple === 'start' && cookie.startsWith('__Secure-better-auth.state=')) {
        const value = cookie.split(';', 1)[0].slice('__Secure-better-auth.state='.length)
        responseHeaders.append('set-cookie', '__Host-shop-apple-state=' + value + '; Path=/; Max-Age=600; Secure; HttpOnly; SameSite=None')
        continue
      }
      if (isCustomerSessionCookie(cookie) || (google && isGoogleStateCookie(cookie))) responseHeaders.append('set-cookie', cookie)
    }
    if (upstream.status >= 300 && upstream.status < 400) return unavailable()
    for (const name of ['content-type', 'retry-after']) {
      const value = upstream.headers.get(name)
      if (value) responseHeaders.set(name, value)
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
  } catch {
    // Do not retry a signup or sign-in that may already have reached Railway.
    if (plan.apple === 'callback') return appleCallbackResponse()
    return google === 'callback' ? googleCallbackResponse(request) : unavailable()
  }
}

export default function proxy(request) {
  try {
    const plan = createCustomerGatewayPlan(request, process.env)
    if (!plan) return Response.json({ success: false, message: 'API endpoint not found.' }, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
    const gatewayProof = getGatewayProof(request, plan)
    if (plan.apple === 'callback' && !gatewayProof) return appleCallbackResponse()
    if (plan.apple === 'start' && !gatewayProof) return unavailable()
    const google = ({ '/api/customer-auth/sign-in/social': 'start', '/api/customer-auth/callback/google': 'callback' })[plan.target.pathname]
    if (gatewayProof || google) return forwardAuth(request, plan, gatewayProof, google)
    const response = rewrite(plan.target, { request: { headers: plan.headers } })
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  } catch {
    return unavailable()
  }
}

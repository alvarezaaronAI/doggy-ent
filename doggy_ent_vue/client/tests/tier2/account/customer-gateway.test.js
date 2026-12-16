import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import { createCustomerGatewayPlan } from '../../../runtime/customerGateway.js'
import { isAllowedCustomerRequest } from '../../../src/shared/utils/customerApiRoutes.js'
import proxy from '../../../proxy.js'

const getVercelProof = vi.hoisted(() => vi.fn())
vi.mock('@vercel/oidc', () => ({ getVercelOidcTokenSync: getVercelProof }))

const env = { VITE_API_BASE_URL: 'https://api.example.test' }
const request = (path, method = 'GET', headers = {}) => new Request(`https://shop.example.test${path}`, { method, headers: { 'sec-fetch-site': 'same-origin', ...headers } })
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); getVercelProof.mockReset(); vi.resetModules(); vi.doUnmock('../../../src/shared/config/applicationSurface.js') })

describe('first-party customer gateway boundary', () => {
  it('isolates Apple state, admits only gated Apple form posts and filters callback cookies', async () => {
    const shop = 'https://chaseandevie.com'
    const start = new Request(shop + '/api/customer-auth/apple/link', { method: 'POST', headers: {
      'sec-fetch-site': 'same-origin', origin: shop, 'x-real-ip': '198.51.100.7',
    } })
    const callback = (extra = {}) => new Request(shop + '/api/customer-auth/callback/apple', { method: 'POST', headers: {
      'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document',
      'content-type': 'application/x-www-form-urlencoded', origin: 'https://appleid.apple.com', 'x-real-ip': '198.51.100.7',
      cookie: '__Host-shop-apple-state=only; __Secure-better-auth.state=other; better-auth.session_token=staff', ...extra,
    } })
    const active = { ...env, CUSTOMER_APPLE_TRANSPORT: 'true', VERCEL: '1', VERCEL_ENV: 'production' }
    expect(createCustomerGatewayPlan(start, env)).toBeNull()
    expect(createCustomerGatewayPlan(callback(), env)).toBeNull()
    for (const extra of [{ origin: shop }, { cookie: '' }, { 'sec-fetch-mode': 'cors' }, { 'content-type': 'application/json' }]) {
      expect(createCustomerGatewayPlan(callback(extra), active)).toBeNull()
    }
    for (const [name, value] of Object.entries(active)) vi.stubEnv(name, value)
    const send = vi.fn()
    vi.stubGlobal('fetch', send)
    expect((await proxy(start)).status).toBe(503)
    expect(send).not.toHaveBeenCalled()
    getVercelProof.mockReturnValue('official-vercel-proof-fixture-only')
    send.mockResolvedValueOnce(Response.json({}, { headers: { 'set-cookie': '__Secure-better-auth.state=only; Secure; HttpOnly' } }))
    expect((await proxy(start)).headers.get('set-cookie')).toContain('__Host-shop-apple-state=only; Path=/; Max-Age=600; Secure; HttpOnly; SameSite=None')
    send.mockResolvedValueOnce(new Response(null, { status: 303, headers: { location: 'https://other.example.test/', 'set-cookie': 'better-auth.session_token=bad' } }))
    const failure = await proxy(callback())
    const outgoing = send.mock.lastCall[1].headers
    expect(outgoing.get('cookie')).toBe('__Secure-better-auth.state=only')
    expect(outgoing.get('x-shop-apple-origin')).toBe(shop)
    expect(failure.headers.get('location')).toBe(shop + '/account/sign-in?apple=not-completed')
    expect(failure.headers.get('set-cookie')).not.toContain('session_token')
  })
  it('selects an isolated storefront artifact for both production and preview deployments', () => {
    const config = JSON.parse(fs.readFileSync(new URL('../../../vercel.json', import.meta.url), 'utf8'))
    expect(config.buildCommand).toBe('npm run build:storefront')
    expect(config.outputDirectory).toBe('dist-storefront')
    expect(config.proxy).toEqual({ entrypoint: 'proxy.js', matcher: '/api/:path*' })
  })
  it.each([
    ['GET', '/api/customer-auth/get-session'], ['GET', '/api/customer-auth/readiness'],
    ['POST', '/api/customer-auth/sign-in/email'], ['POST', '/api/customer-auth/sign-up/email'],
    ['POST', '/api/customer-auth/sign-out'], ['POST', '/api/customer-auth/request-password-reset'],
    ['POST', '/api/customer-auth/reset-password'], ['POST', '/api/customer-auth/send-verification-email'],
    ['GET', '/api/account'], ['GET', '/api/account/profile'], ['PUT', '/api/account/profile'],
    ['GET', '/api/account/notifications'], ['GET', '/api/account/orders'], ['GET', '/api/account/orders/DGE-example'],
    ['GET', '/api/account/issues'], ['GET', '/api/account/issues/ISSUE-example'], ['POST', '/api/account/orders/DGE-example/issues'],
    ['GET', '/api/account/pets'], ['POST', '/api/account/pets'], ['PUT', '/api/account/pets/pet-1'], ['DELETE', '/api/account/pets/pet-1'],
    ['PATCH', '/api/account/pets/pet-1/archive'], ['GET', '/api/account/pets/pet-1/photo'], ['PUT', '/api/account/pets/pet-1/photo'], ['DELETE', '/api/account/pets/pet-1/photo'],
    ['GET', '/api/account/wishlist'], ['PUT', '/api/account/wishlist/product-1'], ['DELETE', '/api/account/wishlist/product-1'],
    ['GET', '/api/checkout/shipping-options'], ['GET', '/api/checkout/payment-configuration'], ['POST', '/api/checkout/preview'],
    ['POST', '/api/checkout/shipping-rates'], ['POST', '/api/checkout/create-payment-intent'], ['POST', '/api/checkout'],
    ['GET', '/api/checkout/orders/DGE-example'], ['GET', '/api/checkout/attempts/attempt-1'], ['POST', '/api/checkout/attempts/attempt-1/finalize'], ['POST', '/api/checkout/attempts/attempt-1/cancel'],
  ])('allows the existing customer route %s %s only through the fixed API', (method, path) => {
    expect(isAllowedCustomerRequest(path, method)).toBe(true)
    expect(createCustomerGatewayPlan(request(path, method), env).target.href).toBe(env.VITE_API_BASE_URL + path)
  })
  it.each(['/api/auth/me', '/api/admin-auth/sign-in/email', '/api/admin/orders', '/api/products', '/api/payments/stripe/webhook', '/api/customer-auth/list-sessions', '/api/account/private-table', '/api/account//pets', '/api/account/pets/name%2Fid'])('does not turn the public site into an unrestricted proxy: %s', path => {
    expect(createCustomerGatewayPlan(request(path), env)).toBeNull()
  })
  it('rejects raw encoded paths and cannot normalize traversal into a staff endpoint', () => {
    expect(isAllowedCustomerRequest('/api/account/pets/%2e%2e', 'GET')).toBe(false)
    expect(createCustomerGatewayPlan(request('/api/account/../../api/admin/orders'), env)).toBeNull()
    const plan = createCustomerGatewayPlan(request('/api/account/pets/%2e%2e'), env)
    expect(plan.target.pathname).toBe('/api/account/')
  })
  it.each(['GET', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'])('rejects an unsupported login method %s', method => {
    expect(createCustomerGatewayPlan(request('/api/customer-auth/sign-in/email', method), env)).toBeNull()
  })
  it.each([
    { origin: 'https://other.example.test' }, { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' },
  ])('rejects other origins and sibling-site requests %j', headers => {
    expect(createCustomerGatewayPlan(request('/api/account/profile', 'PUT', headers), env)).toBeNull()
  })
  it('requires same-origin evidence on writes but allows safe direct reads', () => {
    const direct = new Request('https://shop.example.test/api/customer-auth/sign-out', { method: 'POST' })
    expect(createCustomerGatewayPlan(direct, env)).toBeNull()
    expect(createCustomerGatewayPlan(new Request('https://shop.example.test/api/customer-auth/get-session'), env)).not.toBeNull()
    expect(createCustomerGatewayPlan(new Request(direct, { headers: { origin: 'https://shop.example.test' } }), env)).not.toBeNull()
  })
  it('forwards only customer cookies and necessary headers, not staff or hosting credentials', () => {
    const plan = createCustomerGatewayPlan(request('/api/account/profile', 'GET', {
      cookie: '__Secure-better-auth.session_token=customer-fixture; better-auth.dont_remember=yes; __Secure-better-auth.session_data.0=chunk; doggy-admin.session_token=staff-fixture; _vercel_jwt=hosting-fixture; unrelated=value',
      authorization: 'Bearer not-forwarded', 'x-shop-admin-gateway': 'not-forwarded', 'x-forwarded-host': 'evil.example.test', 'x-forwarded-for': '127.0.0.1',
      'x-checkout-recovery': 'recovery-fixture', 'x-order-receipt': 'receipt-fixture', origin: 'https://shop.example.test', referer: 'https://shop.example.test/account/reset-password?token=private-fixture',
    }), env)
    expect(plan.headers.get('cookie')).toBe('__Secure-better-auth.session_token=customer-fixture; better-auth.dont_remember=yes; __Secure-better-auth.session_data.0=chunk')
    for (const name of ['authorization', 'x-shop-admin-gateway', 'x-forwarded-host', 'x-forwarded-for', 'referer']) expect(plan.headers.has(name)).toBe(false)
    expect(plan.headers.get('origin')).toBe('https://shop.example.test')
    expect(plan.headers.get('x-checkout-recovery')).toBe('recovery-fixture')
    expect(plan.headers.get('x-order-receipt')).toBe('receipt-fixture')
  })
  it('forwards a bounded browser hint only on email signup or sign-in, without trusting caller location headers', () => {
    const path = '/api/customer-auth/sign-in/email'
    const input = { 'user-agent': 'Fixture Safari on iPhone', 'x-forwarded-for': '192.0.2.1', 'x-vercel-ip-country': 'US', 'cf-ipcountry': 'US', 'x-shop-auth-country': 'US', 'x-shop-auth-country-proof': 'caller-fixture', 'x-shop-auth-client-ip': '192.0.2.1', 'x-shop-verified-auth-ip': '192.0.2.1' }
    const signIn = createCustomerGatewayPlan(request(path, 'POST', input), env)
    expect(signIn.headers.get('user-agent')).toBe(input['user-agent'])
    for (const name of ['x-forwarded-for', 'x-vercel-ip-country', 'cf-ipcountry', 'x-shop-auth-country', 'x-shop-auth-country-proof', 'x-shop-auth-client-ip', 'x-shop-verified-auth-ip']) expect(signIn.headers.has(name)).toBe(false)
    expect(createCustomerGatewayPlan(request('/api/customer-auth/sign-up/email', 'POST', input), env).headers.get('user-agent')).toBe(input['user-agent'])
    expect(createCustomerGatewayPlan(request('/api/account/profile', 'GET', input), env).headers.has('user-agent')).toBe(false)
    expect(createCustomerGatewayPlan(request(path, 'POST', { 'user-agent': 'x'.repeat(513) }), env).headers.has('user-agent')).toBe(false)
  })
  it('sends country and proof only to the fixed Railway API, never in browser response headers', async () => {
    vi.stubEnv('VITE_API_BASE_URL', env.VITE_API_BASE_URL)
    vi.stubEnv('VERCEL', '1')
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('CUSTOMER_AUTH_LOCATION_ENABLED', 'true')
    const proof = 'vercel-proof-fixture-no-live-value'
    getVercelProof.mockReturnValue(proof)
    const send = vi.fn(async () => {
      const headers = new Headers({ 'x-shop-auth-country-proof': proof, 'x-shop-auth-client-ip': '198.51.100.7' })
      headers.append('set-cookie', '__Secure-better-auth.session_token=customer-fixture; Secure; HttpOnly; Path=/')
      headers.append('set-cookie', 'doggy-admin.session_token=not-forwarded')
      return Response.json({ user: { name: 'Fixture' } }, { headers })
    })
    vi.stubGlobal('fetch', send)
    for (const action of ['sign-in', 'sign-up']) {
      const path = `/api/customer-auth/${action}/email`
      const incoming = new Request(`https://shop.example.test${path}`, { method: 'POST', headers: {
        'sec-fetch-site': 'same-origin', 'x-vercel-ip-country': 'US', 'x-vercel-ip-city': '%',
        'x-real-ip': '198.51.100.7', 'x-shop-auth-client-ip': '192.0.2.1',
        'x-shop-auth-country': 'CA', 'x-shop-auth-country-proof': 'caller-fixture',
      }, body: '{"fixture":true}' })
      const response = await proxy(incoming)
      const [target, options] = send.mock.lastCall
      expect(target.href).toBe(`${env.VITE_API_BASE_URL}${path}`)
      expect(options.redirect).toBe('manual')
      expect(options.body).toBe(incoming.body)
      expect(options.headers.get('x-shop-auth-country')).toBe('US')
      expect(options.headers.get('x-shop-auth-country-proof')).toBe(proof)
      expect(options.headers.get('x-shop-auth-client-ip')).toBe('198.51.100.7')
      expect(options.headers.has('x-real-ip')).toBe(false)
      expect(options.headers.has('x-vercel-ip-city')).toBe(false)
      expect(response.headers.getSetCookie()).toEqual(['__Secure-better-auth.session_token=customer-fixture; Secure; HttpOnly; Path=/'])
      expect(JSON.stringify([...response.headers])).not.toContain(proof)
      expect(response.headers.has('x-shop-auth-client-ip')).toBe(false)
      expect(response.headers.has('x-middleware-rewrite')).toBe(false)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      expect(await response.json()).toEqual({ user: { name: 'Fixture' } })
    }
    const profile = proxy(request('/api/account/profile', 'GET', { 'x-vercel-ip-country': 'US' }))
    expect(profile.headers.has('x-middleware-request-x-shop-auth-country-proof')).toBe(false)
    vi.stubEnv('VERCEL_ENV', 'preview')
    const preview = proxy(request('/api/customer-auth/sign-in/email', 'POST', { 'x-vercel-ip-country': 'US', 'x-real-ip': '198.51.100.7' }))
    expect(preview.headers.has('x-middleware-request-x-shop-auth-country-proof')).toBe(false)
    vi.stubEnv('VERCEL_ENV', 'production')
    getVercelProof.mockImplementationOnce(() => { throw new Error('Fixture: no proof') })
    const missing = proxy(request('/api/customer-auth/sign-up/email', 'POST', { 'x-vercel-ip-country': 'US', 'x-real-ip': '198.51.100.7' }))
    expect(missing.headers.get('x-middleware-rewrite')).toBe(env.VITE_API_BASE_URL + '/api/customer-auth/sign-up/email')
    expect(missing.headers.has('x-middleware-request-x-shop-auth-country')).toBe(false)
    const noCountry = await proxy(request('/api/customer-auth/sign-in/email', 'POST', { 'x-real-ip': '203.0.113.7' }))
    expect(noCountry.status).toBe(200)
    expect(send.mock.lastCall[1].headers.get('x-shop-auth-client-ip')).toBe('203.0.113.7')
    expect(send.mock.lastCall[1].headers.has('x-shop-auth-country')).toBe(false)
    vi.stubEnv('CUSTOMER_AUTH_LOCATION_ENABLED', 'false')
    const disabled = proxy(request('/api/customer-auth/sign-in/email', 'POST', { 'x-vercel-ip-country': 'US' }))
    expect(disabled.headers.get('x-middleware-rewrite')).toBe(env.VITE_API_BASE_URL + '/api/customer-auth/sign-in/email')
    expect(send).toHaveBeenCalledTimes(3)
  })
  it('never follows an unexpected upstream redirect or retries a submitted auth request', async () => {
    vi.stubEnv('VITE_API_BASE_URL', env.VITE_API_BASE_URL)
    vi.stubEnv('VERCEL', '1')
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('CUSTOMER_AUTH_LOCATION_ENABLED', 'true')
    getVercelProof.mockReturnValue('vercel-proof-fixture-no-live-value')
    const send = vi.fn(async () => Response.redirect('https://other.example.test', 302))
    vi.stubGlobal('fetch', send)
    const response = await proxy(request('/api/customer-auth/sign-up/email', 'POST', { 'x-vercel-ip-country': 'US', 'x-real-ip': '198.51.100.7' }))
    expect(response.status).toBe(503)
    expect(response.headers.has('location')).toBe(false)
    expect(send).toHaveBeenCalledTimes(1)
  })
  it.each([
    ['CUSTOMER_GOOGLE_PILOT_TRANSPORT', 'x-shop-google-pilot-origin', 'x-shop-google-public-origin'],
    ['CUSTOMER_GOOGLE_PUBLIC_TRANSPORT', 'x-shop-google-public-origin', 'x-shop-google-pilot-origin'],
  ])('asserts the specific Google transport mode on approved routes with %s', async (flag, ownHeader, otherHeader) => {
    vi.stubEnv('VITE_API_BASE_URL', env.VITE_API_BASE_URL)
    vi.stubEnv('VERCEL', '1')
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('CUSTOMER_AUTH_LOCATION_ENABLED', 'false')
    const proof = 'pilot-vercel-proof-fixture-only'
    getVercelProof.mockReturnValue(proof)
    const send = vi.fn(async () => Response.json({}))
    vi.stubGlobal('fetch', send)
    const official = 'https://chaseandevie.com'
    const fixture = (host, path, method = 'GET', headers = {}) => new Request(host + path, { method, headers: {
      'sec-fetch-site': 'same-origin', 'x-real-ip': '198.51.100.7', 'x-shop-google-pilot-origin': 'caller',
      'x-shop-google-public-origin': 'caller',
      'x-shop-verified-google-pilot': '1', ...headers,
    } })
    vi.stubEnv('CUSTOMER_GOOGLE_PILOT_TRANSPORT', '')
    vi.stubEnv('CUSTOMER_GOOGLE_PUBLIC_TRANSPORT', '')
    const off = proxy(fixture(official, '/api/customer-auth/readiness'))
    expect(off.headers.get('x-middleware-rewrite')).toBe(env.VITE_API_BASE_URL + '/api/customer-auth/readiness')
    expect(off.headers.has('x-middleware-request-x-shop-auth-client-ip')).toBe(false)
    expect(off.headers.has('x-middleware-request-x-shop-google-pilot-origin')).toBe(false)
    expect(send).not.toHaveBeenCalled()
    expect(getVercelProof).not.toHaveBeenCalled()
    vi.stubEnv(flag, 'true')
    for (const [method, path, headers] of [
      ['GET', '/api/customer-auth/readiness'],
      ['POST', '/api/customer-auth/sign-in/social'],
      ['GET', '/api/customer-auth/callback/google', {
        'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document',
      }],
    ]) {
      await proxy(fixture(official, path, method, headers))
      const outgoing = send.mock.lastCall[1].headers
      expect(outgoing.get(ownHeader)).toBe(official)
      expect(outgoing.has(otherHeader)).toBe(false)
      expect(outgoing.get('x-shop-auth-client-ip')).toBe('198.51.100.7')
      expect(outgoing.get('x-shop-auth-country-proof')).toBe(proof)
      expect(outgoing.has('x-shop-verified-google-pilot')).toBe(false)
    }
    await proxy(fixture('https://other-shop.vercel.app', '/api/customer-auth/sign-in/social', 'POST'))
    expect(send.mock.lastCall[1].headers.has('x-shop-google-pilot-origin')).toBe(false)
    expect(send.mock.lastCall[1].headers.has('x-shop-google-public-origin')).toBe(false)
    expect(send.mock.lastCall[1].headers.has('x-shop-auth-country-proof')).toBe(false)
    const unrelated = proxy(fixture(official, '/api/customer-auth/get-session'))
    expect(unrelated.headers.has('x-middleware-request-x-shop-google-pilot-origin')).toBe(false)
    vi.stubEnv('CUSTOMER_GOOGLE_PILOT_TRANSPORT', 'true')
    vi.stubEnv('CUSTOMER_GOOGLE_PUBLIC_TRANSPORT', 'true')
    const mixed = proxy(fixture(official, '/api/customer-auth/readiness'))
    expect(mixed.headers.has('x-middleware-request-x-shop-google-pilot-origin')).toBe(false)
    expect(mixed.headers.has('x-middleware-request-x-shop-google-public-origin')).toBe(false)
  })
  it('allows only a top-level cross-site Google GET and preserves only customer and state cookies', () => {
    const path = '/api/customer-auth/callback/google'
    const navigation = { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' }
    expect(createCustomerGatewayPlan(request(path, 'GET', { ...navigation, 'sec-fetch-mode': 'cors' }), env)).toBeNull()
    expect(createCustomerGatewayPlan(request(path, 'POST', navigation), env)).toBeNull()
    expect(createCustomerGatewayPlan(request('/api/customer-auth/callback/apple', 'GET', navigation), env)).toBeNull()
    expect(createCustomerGatewayPlan(request('/api/account/profile', 'GET', navigation), env)).toBeNull()
    const cookie = '__Secure-better-auth.state=fixture; doggy-admin.session_token=staff; _vercel_jwt=hosting; better-auth.session_token=shop'
    const plan = createCustomerGatewayPlan(request(path, 'GET', { ...navigation, cookie }), env)
    expect(plan.headers.get('cookie')).toBe('__Secure-better-auth.state=fixture; better-auth.session_token=shop')
    expect(createCustomerGatewayPlan(request('/api/account/profile', 'GET', { cookie }), env).headers.get('cookie')).toBe('better-auth.session_token=shop')
  })
  it('preserves the Google state cookie on start and filters the callback redirect', async () => {
    vi.stubEnv('VITE_API_BASE_URL', env.VITE_API_BASE_URL)
    const stateCookie = '__Secure-better-auth.state=fixture; Secure; HttpOnly; Path=/'
    const sessionCookie = '__Secure-better-auth.session_token=fixture; Secure; HttpOnly; Path=/'
    const maliciousCookie = 'doggy-admin.session_token=staff; Secure; HttpOnly; Path=/'
    const send = vi.fn()
      .mockResolvedValueOnce(Response.json({ url: 'https://accounts.google.com/o/oauth2/v2/auth' }, {
        headers: [['set-cookie', stateCookie], ['set-cookie', maliciousCookie]],
      }))
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: [
        ['location', 'https://shop.example.test/account/sign-in?google=complete&redirect=%2Fcheckout&error_description=private'],
        ['set-cookie', sessionCookie], ['set-cookie', maliciousCookie],
      ] }))
      .mockResolvedValueOnce(Response.redirect('https://elsewhere.example.test/account/sign-in?google=complete'))
    vi.stubGlobal('fetch', send)
    const start = await proxy(request('/api/customer-auth/sign-in/social', 'POST', { origin: 'https://shop.example.test' }))
    expect(start.status).toBe(200)
    expect(start.headers.getSetCookie()).toEqual([stateCookie])
    const callback = request('/api/customer-auth/callback/google?code=fixture')
    const complete = await proxy(callback)
    expect(complete.status).toBe(303)
    expect(complete.headers.get('location')).toBe('https://shop.example.test/account/sign-in?google=complete&redirect=%2Fcheckout')
    expect(complete.headers.getSetCookie()).toEqual([sessionCookie])
    expect(complete.headers.get('referrer-policy')).toBe('no-referrer')
    expect(send.mock.calls.every(([, options]) => options.redirect === 'manual')).toBe(true)
    expect((await proxy(callback)).headers.get('location')).toBe('https://shop.example.test/account/sign-in?google=not-completed')
  })
  it.each(['', 'http://api.example.test', 'https://user:password@api.example.test', 'https://api.example.test/path', 'https://api.example.test?query=1', 'https://api.example.test#fragment', 'https://localhost', 'https://shop.example.test'])('fails closed for invalid fixed configuration %s', value => {
    expect(() => createCustomerGatewayPlan(request('/api/account'), { VITE_API_BASE_URL: value })).toThrow('Customer connection is not configured.')
  })
  it('does not accept a caller-selected upstream and preserves only the request path/query', () => {
    const plan = createCustomerGatewayPlan(request('/api/account/orders?upstream=https://evil.example.test'), env)
    expect(plan.target.origin).toBe('https://api.example.test')
    expect(plan.target.pathname).toBe('/api/account/orders')
    expect(plan.target.search).toBe('?upstream=https://evil.example.test')
  })
  it('retains the documented HTTPS hostname and legacy public-config alias compatibility', () => {
    const plan = createCustomerGatewayPlan(request('/api/account'), { VITE_API_URL: 'api.example.test/' })
    expect(plan.target.href).toBe('https://api.example.test/api/account')
  })
  it('uses the actual routing middleware response without caching private traffic', () => {
    vi.stubEnv('VITE_API_BASE_URL', env.VITE_API_BASE_URL)
    const response = proxy(request('/api/customer-auth/get-session'))
    expect(response.headers.get('x-middleware-rewrite')).toBe('https://api.example.test/api/customer-auth/get-session')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(proxy(request('/api/admin/orders')).status).toBe(404)
    vi.stubEnv('VITE_API_BASE_URL', '')
    vi.stubEnv('VITE_API_URL', '')
    const failure = proxy(request('/api/account'))
    expect(failure.status).toBe(503)
    expect(failure.headers.get('cache-control')).toBe('private, no-store')
  })
})

describe('customer API origin selection', () => {
  async function api(surface, development) {
    vi.resetModules()
    vi.doMock('../../../src/shared/config/applicationSurface.js', () => ({ APPLICATION_SURFACE: surface }))
    vi.stubEnv('DEV', development)
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test')
    return import('../../../src/shared/api/http.js')
  }
  it('uses same-origin sessions, private photos and checkout in the hosted storefront, retaining the public-media API', async () => {
    const value = await api('storefront', false)
    expect(value.getCustomerApiBaseUrl()).toBe('')
    for (const path of ['/api/customer-auth/get-session', '/api/account/profile', '/api/account/pets/pet-1/photo', '/api/account/wishlist', '/api/checkout/preview', '/api/checkout/orders/ref']) expect(value.buildApiUrl(path)).toBe(path)
    expect(value.getApiBaseUrl()).toBe('https://api.example.test')
    expect(value.buildApiUrl('/api/products')).toBe('https://api.example.test/api/products')
    expect(value.buildApiUrl('/api/media/image-1')).toBe('https://api.example.test/api/media/image-1')
  })
  it.each(['combined', 'storefront'])('preserves local %s startup routing, never silently targets the hosted DB', async surface => {
    const value = await api(surface, true)
    expect(value.getCustomerApiBaseUrl()).toBe('https://api.example.test')
    expect(value.buildApiUrl('/api/account/profile')).toBe('https://api.example.test/api/account/profile')
  })
  it('leaves standalone admin on its separate protected gateway', async () => {
    const value = await api('admin', false)
    expect(value.getApiBaseUrl()).toBe('')
    expect(value.buildApiUrl('/api/auth/me')).toBe('/api/auth/me')
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { betterAuth } from 'better-auth'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { memoryAdapter } from 'better-auth/adapters/memory'
import { CUSTOMER_GOOGLE_PILOT_HEADER, getCustomerGoogleConfig } from '../../../src/domains/auth/utils/customerGoogle.js'
import { createCustomerAuthIngress } from '../../../src/app/middleware/auth/customerAuthIngress.js'

const origin = 'https://shop.example.test', backend = 'https://api.example.test'
const officialOrigin = 'https://chaseandevie.com'
const environment = { CUSTOMER_GOOGLE_ORIGIN: origin, GOOGLE_CLIENT_ID: 'web-client-fixture', GOOGLE_CLIENT_SECRET: 'oauth-secret-fixture' }
const pilotEnv = { NODE_ENV: 'production', CUSTOMER_GOOGLE_MODE: 'pilot', CUSTOMER_GOOGLE_PILOT_EMAIL: 'pilotfixture@gmail.com',
  CUSTOMER_GOOGLE_PILOT_IP: '198.51.100.7', CUSTOMER_GOOGLE_PILOT_UNTIL: new Date(Date.now() + 3600_000).toISOString(),
}
const store = vi.hoisted(() => ({ findUser: vi.fn(), profile: vi.fn(), notifications: vi.fn(), event: vi.fn(), mail: vi.fn() }))
vi.mock('../../../src/db/prisma.js', () => ({ prisma: {
  user: { findUnique: store.findUser }, customerProfile: { upsert: store.profile },
  customerNotificationPreference: { upsert: store.notifications }, customerAccountEvent: { create: store.event },
} }))
vi.mock('../../../src/domains/emails/services/emailProvider.service.js', () => ({ queueEmail: store.mail, hasCustomerVerificationSender: vi.fn() }))

let engine, db, exchange, googleProfile, shopOrigin
const credential = { sub: 'google-fixture', email: 'shopper@example.test', email_verified: true, hd: 'example.test', name: 'Example Shopper', picture: 'https://pictures.example.test/image' }
const startBody = { provider: 'google', disableRedirect: true, callbackURL: '/checkout' }

function request(path, { body, cookie, requestOrigin = shopOrigin, admitted = false } = {}) {
  return engine.handler(new Request(backend + '/api/customer-auth' + path, {
    method: body ? 'POST' : 'GET',
    headers: { ...(requestOrigin && { origin: requestOrigin }), ...(body && { 'content-type': 'application/json' }),
      ...(cookie && { cookie }), ...(admitted && { [CUSTOMER_GOOGLE_PILOT_HEADER]: '1' }) },
    ...(body && { body: JSON.stringify(body) }),
  }))
}

function cookiePairs(response) {
  return response.headers.getSetCookie().map(value => value.split(';', 1)[0]).join('; ')
}

async function begin(admitted = false) {
  const response = await request('/sign-in/social', { body: startBody, admitted })
  expect(response.status).toBe(200)
  const url = new URL((await response.json()).url)
  expect(url.origin).toBe('https://accounts.google.com')
  expect(url.searchParams.get('redirect_uri')).toBe(shopOrigin + '/api/customer-auth/callback/google')
  expect(url.searchParams.get('code_challenge_method')).toBe('S256')
  expect(url.searchParams.get('scope').split(' ').sort()).toEqual(['email', 'openid', 'profile'])
  expect(cookiePairs(response)).toMatch(/better-auth\.state=/)
  return { state: url.searchParams.get('state'), cookie: cookiePairs(response), setCookies: response.headers.getSetCookie() }
}

async function complete({ state, cookie }, query = 'code=test-code', admitted = false) {
  return request('/callback/google?state=' + encodeURIComponent(state) + '&' + query, { cookie, requestOrigin: '', admitted })
}

async function engineFromService() {
  vi.resetModules()
  const { customerAuth } = await import('../../../src/domains/auth/services/customerAuth.service.js')
  const options = customerAuth.options
  return betterAuth({ ...options, plugins: [], database: memoryAdapter(db),
    advanced: { ...options.advanced, disableOriginCheck: false },
  })
}

beforeEach(async () => {
  shopOrigin = origin
  const env = { ...environment, FRONTEND_URL: origin, BETTER_AUTH_URL: backend, BETTER_AUTH_SECRET: 'test-only-signing-secret-not-for-deployment' }
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
  vi.stubEnv('BETTER_AUTH_API_KEY', '')
  db = { user: [], account: [], session: [], verification: [] }
  store.findUser.mockImplementation(async ({ where }) => {
    const user = db.user.find(user => user.id === where.id)
    return user && { ...user, accounts: db.account.filter(a => a.userId === user.id && a.providerId === 'apple') }
  })
  engine = await engineFromService()
  googleProfile = { ...credential }
  exchange = vi.fn(async (input, options) => {
    expect(String(input)).toBe('https://oauth2.googleapis.com/token')
    const form = new URLSearchParams(options.body)
    expect(form.get('redirect_uri')).toBe(shopOrigin + '/api/customer-auth/callback/google')
    expect(form.get('code_verifier')).toBeTruthy()
    const claims = Buffer.from(JSON.stringify(googleProfile)).toString('base64url')
    return Response.json({ access_token: 'transient-test-access', refresh_token: 'transient-test-refresh', id_token: 'e30.' + claims + '.fixture', token_type: 'Bearer', expires_in: 300 })
  })
  vi.stubGlobal('fetch', exchange)
})
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); Object.values(store).forEach(mock => mock.mockReset()) })

describe('customer-only Google OAuth with a memory database', () => {
  it('connects Apple explicitly to a verified Google customer and returns to the same user only', async () => {
    shopOrigin = officialOrigin
    for (const [name, value] of Object.entries({
      CUSTOMER_GOOGLE_ORIGIN: officialOrigin, FRONTEND_URL: officialOrigin, NODE_ENV: 'production',
      CUSTOMER_GOOGLE_MODE: 'public', CUSTOMER_APPLE_ENABLED: 'true', APPLE_SERVICES_ID: 'test.example.shop',
      APPLE_CLIENT_SECRET: 'fixture-only',
    })) vi.stubEnv(name, value)
    engine = await engineFromService()
    const { appleRequest, appleReturn } = await import('../../../src/domains/auth/controllers/customerApple.controller.js')
    const googleLogin = await complete(await begin(true), undefined, true)
    const cookie = cookiePairs(googleLogin)
    expect(db.user).toHaveLength(1)
    const owner = db.user[0].id
    const profile = { sub: 'apple-fixture', email: credential.email, email_verified: 'true' }
    const { publicKey, privateKey } = await generateKeyPair('RS256')
    const key = { ...await exportJWK(publicKey), kid: 'test', alg: 'RS256' }
    let audience = 'test.example.shop'
    vi.stubGlobal('fetch', async (input, options) => {
      if (String(input) === 'https://appleid.apple.com/auth/keys') return Response.json({ keys: [key] })
      expect(String(input)).toBe('https://appleid.apple.com/auth/token')
      expect(new URLSearchParams(options.body).get('redirect_uri')).toBe(officialOrigin + '/api/customer-auth/callback/apple')
      const token = await new SignJWT(profile).setProtectedHeader({ alg: 'RS256', kid: 'test' })
        .setIssuedAt().setExpirationTime('5m').setAudience(audience).setIssuer('https://appleid.apple.com').sign(privateKey)
      return Response.json({ access_token: 'transient', refresh_token: 'temporary', id_token: token, token_type: 'Bearer', expires_in: 300 })
    })
    async function roundTrip(action) {
      const start = await engine.handler(appleRequest({ cookie }, action))
      expect(start.status).toBe(200)
      const url = new URL((await start.json()).url)
      expect(url.origin).toBe('https://appleid.apple.com')
      expect(url.searchParams.get('response_mode')).toBe('form_post')
      expect(url.searchParams.get('redirect_uri')).toBe(officialOrigin + '/api/customer-auth/callback/apple')
      expect(cookiePairs(start)).toContain('__Secure-better-auth.state=')
      const state = url.searchParams.get('state')
      const callback = appleRequest({ cookie: cookiePairs(start) }, 'callback', { state, code: 'fixture-code' })
      return appleReturn(await engine.handler(callback))
    }
    expect((await roundTrip('sign-in')).headers.get('location')).toContain('not-completed')
    expect(db.account).toHaveLength(1)
    audience = 'other.example.shop'
    expect((await roundTrip('link')).headers.get('location')).toContain('not-connected')
    expect(db.account).toHaveLength(1)
    audience = 'test.example.shop'
    profile.email = 'relay@example.test'
    expect((await roundTrip('sign-in')).headers.get('location')).toContain('not-completed')
    expect(db.user).toHaveLength(1)
    expect((await roundTrip('link')).headers.get('location')).toContain('not-connected')
    expect(db.account).toHaveLength(1)
    profile.email = credential.email
    expect((await roundTrip('link')).headers.get('location')).toBe(officialOrigin + '/account/profile?apple=connected')
    expect(db.account).toHaveLength(2)
    expect(db.account.find(a => a.providerId === 'apple')).toMatchObject({ userId: owner, accessToken: null, refreshToken: null, idToken: null })
    const login = await roundTrip('sign-in')
    expect(login.headers.get('location')).toBe(officialOrigin + '/account/sign-in?apple=complete')
    expect(await (await request('/get-session', { cookie: cookiePairs(login) })).json()).toMatchObject({ user: { id: owner } })
    db.user[0].status = 'DEACTIVATED'
    expect(cookiePairs(await roundTrip('sign-in'))).toBe('')
    expect(db.user).toHaveLength(1)
    expect(store.mail).not.toHaveBeenCalled()
  })
  it('requires configured credentials and an exact trusted origin', () => {
    expect(getCustomerGoogleConfig(environment, [origin])).not.toBeNull()
    expect(getCustomerGoogleConfig({ ...environment, GOOGLE_CLIENT_SECRET: '' }, [origin])).toBeNull()
    expect(getCustomerGoogleConfig(environment, [backend])).toBeNull()
    expect(getCustomerGoogleConfig({ ...environment, CUSTOMER_GOOGLE_ORIGIN: origin + '/shop' }, [origin])).toBeNull()
  })

  it('creates one verified customer, discards tokens and signs them back in without a duplicate', async () => {
    for (let index = 0; index < 2; index++) {
      const response = await complete(await begin())
      const location = new URL(response.headers.get('location'))
      expect(location.href).toBe(origin + '/account/sign-in?google=complete&redirect=%2Fcheckout')
      const session = await request('/get-session', { cookie: cookiePairs(response) })
      expect(await session.json()).toMatchObject({ user: { email: credential.email, role: 'CUSTOMER', emailVerified: true, image: null } })
      expect(db.user).toHaveLength(1)
      expect(db.account).toHaveLength(1)
      expect(db.account[0]).toMatchObject({ providerId: 'google', accessToken: null, refreshToken: null, idToken: null })
    }
    expect(exchange).toHaveBeenCalledTimes(2)
  })

  it('keeps production Google state and session cookies secure and host-only', async () => {
    for (const [name, value] of Object.entries(pilotEnv)) vi.stubEnv(name, value)
    engine = await engineFromService()
    googleProfile.email = pilotEnv.CUSTOMER_GOOGLE_PILOT_EMAIL

    const start = await begin(true)
    const state = start.setCookies.find(value => value.startsWith('__Secure-better-auth.state='))
    expect(state).toMatch(/;\s*Secure(?:;|$)/i)
    expect(state).toMatch(/;\s*HttpOnly(?:;|$)/i)
    expect(state).not.toMatch(/;\s*Domain=/i)

    const callback = await complete(start, undefined, true)
    const session = callback.headers.getSetCookie().find(value => value.startsWith('__Secure-better-auth.session_token='))
    expect(session).toMatch(/;\s*Secure(?:;|$)/i)
    expect(session).toMatch(/;\s*HttpOnly(?:;|$)/i)
    expect(session).toMatch(/;\s*SameSite=None(?:;|$)/i)
    expect(session).not.toMatch(/;\s*Domain=/i)
    expect(await (await request('/get-session', { cookie: cookiePairs(callback) })).json())
      .toMatchObject({ user: { emailVerified: true, role: 'CUSTOMER' } })
    expect(store.profile).toHaveBeenCalledTimes(1)
    expect(store.event).toHaveBeenCalledTimes(1)
    expect(store.mail).not.toHaveBeenCalled()
  })

  it('keeps production off without a complete pilot configuration or after mode turns off', async () => {
    const config = { ...environment, ...pilotEnv }
    expect(getCustomerGoogleConfig({ ...environment, RAILWAY_ENVIRONMENT_NAME: 'production' }, [origin])).toBeNull()
    for (const values of [{ CUSTOMER_GOOGLE_MODE: '' }, { CUSTOMER_GOOGLE_MODE: 'public' },
      { CUSTOMER_GOOGLE_PILOT_IP: '198.51.100.0/24' }, { CUSTOMER_GOOGLE_PILOT_IP: 'fe80::1%en0' },
      { CUSTOMER_GOOGLE_PILOT_EMAIL: 'tester@example.test' }, { CUSTOMER_GOOGLE_PILOT_UNTIL: '2020-01-01T00:00:00Z' }]) {
      expect(getCustomerGoogleConfig({ ...config, ...values }, [origin])).toBeNull()
    }
    for (const [name, value] of Object.entries(pilotEnv)) vi.stubEnv(name, value)
    engine = await engineFromService()
    const started = await begin(true)
    vi.stubEnv('CUSTOMER_GOOGLE_MODE', '')
    engine = await engineFromService()
    expect((await request('/sign-in/social', { body: startBody, admitted: true })).ok).toBe(false)
    expect((await complete(started, undefined, true)).headers.getSetCookie()).toHaveLength(0)
    expect(exchange).not.toHaveBeenCalled()
  })

  it('configures public access only for the exact official origin with no residual tester settings', () => {
    const settings = { ...environment, CUSTOMER_GOOGLE_ORIGIN: officialOrigin, NODE_ENV: 'production', CUSTOMER_GOOGLE_MODE: 'public' }
    expect(getCustomerGoogleConfig(settings, [officialOrigin])).toMatchObject({ publicAccess: true })
    expect(getCustomerGoogleConfig(settings, [origin])).toBeNull()
    expect(getCustomerGoogleConfig({ ...settings, CUSTOMER_GOOGLE_ORIGIN: origin }, [origin])).toBeNull()
    expect(getCustomerGoogleConfig({ ...settings, CUSTOMER_GOOGLE_PILOT_IP: '198.51.100.7' }, [officialOrigin])).toBeNull()
    expect(getCustomerGoogleConfig({ ...settings, CUSTOMER_GOOGLE_MODE: '' }, [officialOrigin])).toBeNull()
  })

  it('requires storefront admission at both ends of public sign-in and sends no welcome email', async () => {
    shopOrigin = officialOrigin
    for (const [name, value] of Object.entries({
      CUSTOMER_GOOGLE_ORIGIN: officialOrigin, FRONTEND_URL: officialOrigin, NODE_ENV: 'production', CUSTOMER_GOOGLE_MODE: 'public',
    })) vi.stubEnv(name, value)
    engine = await engineFromService()
    const denied = await request('/sign-in/social', { body: startBody })
    expect(denied.status).toBe(404)
    expect(denied.headers.getSetCookie()).toHaveLength(0)
    expect((await complete(await begin(true))).headers.getSetCookie()).toHaveLength(0)
    expect(exchange).not.toHaveBeenCalled()
    const response = await complete(await begin(true), undefined, true)
    expect(response.headers.get('location')).toBe(officialOrigin + '/account/sign-in?google=complete&redirect=%2Fcheckout')
    expect(await (await request('/get-session', { cookie: cookiePairs(response) })).json())
      .toMatchObject({ user: { email: credential.email, emailVerified: true, role: 'CUSTOMER' } })
    expect(store.mail).not.toHaveBeenCalled()
  })

  it('expires a running pilot before the callback can exchange a code', async () => {
    for (const [name, value] of Object.entries(pilotEnv)) vi.stubEnv(name, value)
    engine = await engineFromService()
    const started = await begin(true)
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.parse(pilotEnv.CUSTOMER_GOOGLE_PILOT_UNTIL) + 1)
    try {
      expect((await complete(started, undefined, true)).headers.getSetCookie()).toHaveLength(0)
      expect(exchange).not.toHaveBeenCalled()
    } finally { now.mockRestore() }
  })

  it('rejects a wrong network before OAuth and a different Google identity before signup', async () => {
    for (const [name, value] of Object.entries(pilotEnv)) vi.stubEnv(name, value)
    engine = await engineFromService()
    const rejected = await request('/sign-in/social', { body: startBody })
    expect(rejected.status).toBe(404)
    expect(rejected.headers.getSetCookie()).toHaveLength(0)
    const started = await begin(true)
    await complete(started)
    expect(exchange).not.toHaveBeenCalled()
    expect(db.user).toHaveLength(0)
    googleProfile.email = 'otherfixture@gmail.com'
    expect((await complete(await begin(true), undefined, true)).headers.get('location')).toContain('google=not-completed')
    expect(db.user).toHaveLength(0)
    expect(db.account).toHaveLength(0)
    expect(db.session).toHaveLength(0)
    expect(store.profile).not.toHaveBeenCalled()
    expect(store.mail).not.toHaveBeenCalled()
  })

  it('treats a Google cancellation as a safe return without creating a customer', async () => {
    const cancelled = await complete(await begin(), 'error=access_denied')
    expect(cancelled.headers.get('location')).toContain(origin + '/account/sign-in?google=not-completed&redirect=%2Fcheckout')
    expect(exchange).not.toHaveBeenCalled()
    expect(db.user).toHaveLength(0)
  })

  it('rejects unverified provider email and does not implicitly link an existing email', async () => {
    googleProfile.email_verified = false
    expect((await complete(await begin())).headers.get('location')).toContain('google=not-completed')
    expect(db.user).toHaveLength(0)
    googleProfile.email_verified = true
    delete googleProfile.hd
    expect((await complete(await begin())).headers.get('location')).toContain('google=not-completed')
    expect(db.user).toHaveLength(0)
    db.user.push({ id: 'existing', ...credential, emailVerified: true, role: 'CUSTOMER', status: 'ACTIVE' })
    googleProfile.hd = 'example.test'
    expect((await complete(await begin())).headers.get('location')).toContain('google=not-completed')
    expect(db.user).toHaveLength(1)
    expect(db.account).toHaveLength(0)
    expect(db.session).toHaveLength(0)
  })

  it('rejects a moved email, disabled user or staff role on an existing Google identity', async () => {
    expect((await complete(await begin())).headers.get('location')).toContain('google=complete')
    googleProfile.email = 'changed@example.test'
    expect((await complete(await begin())).headers.get('location')).toContain('google=not-completed')
    googleProfile.email = credential.email
    db.user[0].status = 'DEACTIVATED'
    expect((await complete(await begin())).headers.get('location')).toContain('google=not-completed')
    db.user[0].status = 'ACTIVE'
    db.user[0].role = 'ADMIN'
    expect((await complete(await begin())).headers.get('location')).toContain('google=not-completed')
    expect(db.session).toHaveLength(1)
  })

  it('preserves the same-browser state requirement', async () => {
    const { state } = await begin()
    const rejected = await complete({ state })
    expect(rejected.headers.get('location')).toContain('google=not-completed')
    expect(exchange).not.toHaveBeenCalled()
  })
})

describe('pilot ingress admits only the verified storefront workload', () => {
  const config = getCustomerGoogleConfig({ ...environment, ...pilotEnv }, [origin])
  const proof = 'fixture-trusted-vercel-proof'
  const fakeVerifier = input => input === proof
  const headers = {
    'x-shop-auth-country-proof': proof,
    'x-shop-auth-client-ip': pilotEnv.CUSTOMER_GOOGLE_PILOT_IP,
    'x-shop-google-pilot-origin': origin,
  }
  it.each([['GET', '/readiness'], ['POST', '/sign-in/social'], ['GET', '/callback/google']])(
    'requires a trusted workload, exact host, and tester IP on %s %s', async (method, path) => {
      const run = async extra => {
        const req = { method, path, headers: { ...headers, [CUSTOMER_GOOGLE_PILOT_HEADER]: '1', ...extra },
          ip: pilotEnv.CUSTOMER_GOOGLE_PILOT_IP }
        await createCustomerAuthIngress(fakeVerifier, config)(req, {}, () => {})
        return req.headers
      }
      expect((await run({}))[CUSTOMER_GOOGLE_PILOT_HEADER]).toBe('1')
      for (const bad of [{ 'x-shop-auth-country-proof': '' }, { 'x-shop-auth-country-proof': 'wrong-project' },
        { 'x-shop-auth-client-ip': '198.51.100.8' }, { 'x-shop-google-pilot-origin': 'https://preview.example.test' },
        { 'x-shop-google-pilot-origin': undefined, 'x-shop-google-public-origin': origin }]) {
        const result = await run(bad)
        expect(result[CUSTOMER_GOOGLE_PILOT_HEADER]).toBeUndefined()
        expect(result['x-shop-auth-country-proof']).toBeUndefined()
      }
    },
  )

  it.each([['GET', '/readiness'], ['POST', '/sign-in/social'], ['GET', '/callback/google']])(
    'requires the public storefront signal and verified workload on %s %s', async (method, path) => {
    const settings = { ...environment, NODE_ENV: 'production', CUSTOMER_GOOGLE_ORIGIN: officialOrigin, CUSTOMER_GOOGLE_MODE: 'public' }
    const ingress = createCustomerAuthIngress(fakeVerifier, getCustomerGoogleConfig(settings, [officialOrigin]))
    const admission = async (overrides = {}) => {
      const req = { method, path, ip: '192.0.2.5',
        headers: { 'x-shop-auth-country-proof': proof, 'x-shop-auth-client-ip': pilotEnv.CUSTOMER_GOOGLE_PILOT_IP,
          'x-shop-google-public-origin': officialOrigin, [CUSTOMER_GOOGLE_PILOT_HEADER]: '1', ...overrides } }
      await ingress(req, {}, () => {})
      return req.headers[CUSTOMER_GOOGLE_PILOT_HEADER]
    }
    expect(await admission()).toBe('1')
    expect(await admission({ 'x-shop-auth-client-ip': '2001:db8::2' })).toBe('1')
    expect(await admission({ 'x-shop-auth-client-ip': 'unknown' })).toBeUndefined()
    expect(await admission({ 'x-shop-auth-country-proof': 'wrong-project' })).toBeUndefined()
    expect(await admission({ 'x-shop-google-public-origin': origin })).toBeUndefined()
    expect(await admission({ 'x-shop-google-public-origin': undefined, 'x-shop-google-pilot-origin': officialOrigin })).toBeUndefined()
    expect(await admission({ 'x-shop-google-pilot-origin': officialOrigin })).toBeUndefined()
  })
})

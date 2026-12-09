import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { betterAuth } from 'better-auth'
import { memoryAdapter } from 'better-auth/adapters/memory'
import { getCustomerGoogleConfig } from '../../../src/domains/auth/utils/customerGoogle.js'

const origin = 'https://shop.example.test', backend = 'https://api.example.test'
const environment = { CUSTOMER_GOOGLE_ORIGIN: origin, GOOGLE_CLIENT_ID: 'web-client-fixture', GOOGLE_CLIENT_SECRET: 'oauth-secret-fixture' }
const store = vi.hoisted(() => ({ findUser: vi.fn() }))
vi.mock('../../../src/db/prisma.js', () => ({ prisma: { user: { findUnique: store.findUser } } }))
vi.mock('../../../src/domains/emails/services/emailProvider.service.js', () => ({ queueEmail: vi.fn(), hasCustomerVerificationSender: vi.fn() }))

let engine, db, exchange, googleProfile
const credential = { sub: 'google-fixture', email: 'shopper@example.test', email_verified: true, hd: 'example.test', name: 'Example Shopper', picture: 'https://pictures.example.test/image' }
const startBody = { provider: 'google', disableRedirect: true, callbackURL: '/checkout' }

function request(path, { body, cookie, requestOrigin = origin } = {}) {
  return engine.handler(new Request(backend + '/api/customer-auth' + path, {
    method: body ? 'POST' : 'GET',
    headers: { ...(requestOrigin && { origin: requestOrigin }), ...(body && { 'content-type': 'application/json' }), ...(cookie && { cookie }) },
    ...(body && { body: JSON.stringify(body) }),
  }))
}

function cookiePairs(response) {
  return response.headers.getSetCookie().map(value => value.split(';', 1)[0]).join('; ')
}

async function begin() {
  const response = await request('/sign-in/social', { body: startBody })
  expect(response.status).toBe(200)
  const url = new URL((await response.json()).url)
  expect(url.origin).toBe('https://accounts.google.com')
  expect(url.searchParams.get('redirect_uri')).toBe(origin + '/api/customer-auth/callback/google')
  expect(url.searchParams.get('code_challenge_method')).toBe('S256')
  expect(url.searchParams.get('scope').split(' ').sort()).toEqual(['email', 'openid', 'profile'])
  expect(cookiePairs(response)).toMatch(/better-auth\.state=/)
  return { state: url.searchParams.get('state'), cookie: cookiePairs(response), setCookies: response.headers.getSetCookie() }
}

async function complete({ state, cookie }, query = 'code=test-code') {
  return request('/callback/google?state=' + encodeURIComponent(state) + '&' + query, { cookie, requestOrigin: '' })
}

async function engineFromService() {
  vi.resetModules()
  const { customerAuth } = await import('../../../src/domains/auth/services/customerAuth.service.js')
  const options = customerAuth.options
  return betterAuth({ ...options, plugins: [], database: memoryAdapter(db),
    advanced: { ...options.advanced, disableOriginCheck: false },
    databaseHooks: { ...options.databaseHooks, user: undefined },
  })
}

beforeEach(async () => {
  const env = { ...environment, FRONTEND_URL: origin, BETTER_AUTH_URL: backend, BETTER_AUTH_SECRET: 'test-only-signing-secret-not-for-deployment' }
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
  vi.stubEnv('BETTER_AUTH_API_KEY', '')
  db = { user: [], account: [], session: [], verification: [] }
  store.findUser.mockImplementation(async ({ where }) => db.user.find(user => user.id === where.id))
  engine = await engineFromService()
  googleProfile = { ...credential }
  exchange = vi.fn(async (input, options) => {
    expect(String(input)).toBe('https://oauth2.googleapis.com/token')
    const form = new URLSearchParams(options.body)
    expect(form.get('redirect_uri')).toBe(origin + '/api/customer-auth/callback/google')
    expect(form.get('code_verifier')).toBeTruthy()
    const claims = Buffer.from(JSON.stringify(googleProfile)).toString('base64url')
    return Response.json({ access_token: 'transient-test-access', refresh_token: 'transient-test-refresh', id_token: 'e30.' + claims + '.fixture', token_type: 'Bearer', expires_in: 300 })
  })
  vi.stubGlobal('fetch', exchange)
})
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); store.findUser.mockReset() })

describe('customer-only Google OAuth with a memory database', () => {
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
    vi.stubEnv('NODE_ENV', 'production')
    engine = await engineFromService()

    const start = await begin()
    const state = start.setCookies.find(value => value.startsWith('__Secure-better-auth.state='))
    expect(state).toMatch(/;\s*Secure(?:;|$)/i)
    expect(state).toMatch(/;\s*HttpOnly(?:;|$)/i)
    expect(state).not.toMatch(/;\s*Domain=/i)

    const callback = await complete(start)
    const session = callback.headers.getSetCookie().find(value => value.startsWith('__Secure-better-auth.session_token='))
    expect(session).toMatch(/;\s*Secure(?:;|$)/i)
    expect(session).toMatch(/;\s*HttpOnly(?:;|$)/i)
    expect(session).toMatch(/;\s*SameSite=None(?:;|$)/i)
    expect(session).not.toMatch(/;\s*Domain=/i)
    expect(await (await request('/get-session', { cookie: cookiePairs(callback) })).json())
      .toMatchObject({ user: { emailVerified: true, role: 'CUSTOMER' } })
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

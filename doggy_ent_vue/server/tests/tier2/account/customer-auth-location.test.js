import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { betterAuth } from 'better-auth'
import { memoryAdapter } from 'better-auth/adapters/memory'
import { dash } from '@better-auth/infra'
import express from 'express'
import { once } from 'node:events'
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { getRequest, setResponse } from 'better-call/node'
import { createCustomerAuthIngress } from '../../../src/app/middleware/auth/customerAuthIngress.js'
import { createStorefrontAuthRateLimiter } from '../../../src/app/middleware/security/rateLimit.middleware.js'
import {
  createCustomerAuthGatewayVerifier, customerAuthLocation, CUSTOMER_AUTH_RATE_IP_HEADER,
} from '../../../src/domains/auth/utils/customerAuthLocation.js'

const identity = { teamSlug: 'fixture', teamId: 'team_fixture', projectName: 'shop', projectId: 'prj_fixture' }
const issuer = 'https://oidc.vercel.com/fixture'
const subject = 'owner:fixture:project:shop:environment:production'
const audience = 'https://vercel.com/fixture'
const userAgent = 'Fixture Safari on iPhone'
let keys, keySet, verifyGateway

beforeAll(async () => {
  keys = await generateKeyPair('RS256', { extractable: true })
  const jwk = await exportJWK(keys.publicKey)
  keySet = createLocalJWKSet({ keys: [{ ...jwk, kid: 'fixture' }] })
  verifyGateway = createCustomerAuthGatewayVerifier(JSON.stringify(identity), () => keySet)
})

afterEach(() => vi.unstubAllGlobals())

function proof(claims = {}, times = {}) {
  return new SignJWT({
    owner_id: identity.teamId, project_id: identity.projectId, environment: 'production',
    iss: issuer, sub: subject, aud: audience, ...claims,
  }).setProtectedHeader({ alg: 'RS256', kid: 'fixture' })
    .setIssuedAt(times.issuedAt ?? Math.floor(Date.now() / 1000))
    .setExpirationTime(times.expiry ?? '5m').sign(keys.privateKey)
}

async function runIngressFixture(run, { plugins = [], nativeLimit = false, expressMax = 80 } = {}) {
  const app = express()
  const server = app.listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const baseURL = `http://127.0.0.1:${server.address().port}`
    const auth = betterAuth({
      baseURL, basePath: '/api/customer-auth', secret: 'fixture-signing-secret-not-for-any-deployment',
      database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
      emailAndPassword: { enabled: true },
      rateLimit: { enabled: nativeLimit },
      advanced: { ipAddress: { ipAddressHeaders: [CUSTOMER_AUTH_RATE_IP_HEADER] } },
      plugins,
    })
    app.use('/api/customer-auth', createCustomerAuthIngress(verifyGateway), createStorefrontAuthRateLimiter({ max: expressMax }))
    app.all('/api/customer-auth/*splat', async (req, res) => {
      const request = getRequest({ request: req, base: baseURL, bodySizeLimit: 100 * 1024 })
      await setResponse(res, await auth.handler(request))
    })
    const send = (action, body, hints = {}) => fetchNative(`${baseURL}/api/customer-auth/${action}/email`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': userAgent, ...hints },
      body: JSON.stringify(body),
    })
    await run({ auth, send })
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
}

const fetchNative = globalThis.fetch
const account = { email: 'session-hint@example.test', password: 'fixture-only-password-123' }
const gatewayHeaders = (address, token) => ({
  'x-shop-auth-client-ip': address,
  ...(token ? { 'x-shop-auth-country-proof': token } : {}),
})

describe('verified country hint for Better Auth', () => {
  it('accepts only the pinned production workload in team or global issuer mode', async () => {
    expect(await verifyGateway(await proof())).toBe(true)
    expect(await verifyGateway(await proof({ iss: 'https://oidc.vercel.com' }))).toBe(true)
  })

  it('rejects missing, malformed, expired, and unrelated workload proofs', async () => {
    expect(await verifyGateway()).toBe(false)
    expect(await verifyGateway('not-a-token')).toBe(false)
    for (const claims of [{ project_id: 'prj_other' }, { owner_id: 'team_other' }, { aud: 'https://vercel.com/other' }, { environment: 'preview' }]) {
      expect(await verifyGateway(await proof(claims))).toBe(false)
    }
    const expired = Math.floor(Date.now() / 1000) - 30
    expect(await verifyGateway(await proof({}, { issuedAt: expired - 60, expiry: expired }))).toBe(false)
    const disabled = createCustomerAuthGatewayVerifier(undefined, () => { throw new Error('Unconfigured verification must not initialize') })
    expect(await disabled(await proof())).toBe(false)
  })

  it('delivers fresh signup and sign-in events with country/device through the pinned Dash plugin', async () => {
    const events = []
    vi.stubGlobal('fetch', vi.fn(async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input)
      if (url.href !== 'https://dash.fixture.test/api/v1/events/track') throw new Error('Unexpected provider request in isolated test')
      events.push(input instanceof Request && !init?.body ? await input.json() : JSON.parse(init.body))
      return Response.json({ ok: true })
    }))
    const token = await proof()
    await runIngressFixture(async ({ send }) => {
      const trusted = { ...gatewayHeaders('198.51.100.7', token), 'x-shop-auth-country': 'US' }
      expect((await send('sign-up', { name: 'Session Hint', ...account }, trusted)).status).toBe(200)
      expect((await send('sign-in', account, trusted)).status).toBe(200)
      expect((await send('sign-in', account, {
        ...gatewayHeaders('203.0.113.7'), 'x-shop-auth-country': 'CA', 'x-shop-verified-auth-country': 'CA',
        'x-forwarded-for': '192.0.2.41', 'cf-ipcountry': 'CA',
      })).status).toBe(200)
    }, { plugins: [dash({ apiUrl: 'https://dash.fixture.test', apiKey: 'dash-fixture-only' }), customerAuthLocation()] })
    await vi.waitFor(() => expect(events.filter(event => event.eventType === 'user_signed_in')).toHaveLength(3))
    const signedIn = events.filter(event => event.eventType === 'user_signed_in')
    expect(signedIn.filter(event => event.countryCode === 'US')).toHaveLength(2)
    expect(signedIn.filter(event => event.country === undefined)).toHaveLength(1)
    for (const event of signedIn) {
      expect(event.eventData.userAgent).toBe(userAgent)
      expect(event).not.toHaveProperty('ipAddress')
      expect(event).not.toHaveProperty('city')
    }
    expect(JSON.stringify(events)).not.toContain(token)
  })

  it.each([
    { layer: 'Better Auth', expressMax: 80, nativeLimit: true, attempts: 3 },
    { layer: 'Express', expressMax: 2, nativeLimit: false, attempts: 2 },
  ])('separates two fixture networks at $layer even through one proxy peer', async options => {
    const token = await proof()
    await runIngressFixture(async ({ auth, send }) => {
      await auth.api.signUpEmail({ body: { name: 'Rate Limit Fixture', ...account } })
      const netA = gatewayHeaders('198.51.100.7', token)
      const netB = gatewayHeaders('203.0.113.7', token)
      for (let i = 0; i < options.attempts; i++) expect((await send('sign-in', account, netA)).status).toBe(200)
      expect((await send('sign-in', account, netA)).status).toBe(429)
      const stillWorking = await send('sign-in', account, netB)
      expect(stillWorking.status).toBe(200)
      expect(stillWorking.headers.getSetCookie().length).toBeGreaterThan(0)
    }, options)
  })

  it('ignores caller-selected relay and internal addresses when the proof is absent or invalid', async () => {
    await runIngressFixture(async ({ auth, send }) => {
      await auth.api.signUpEmail({ body: { name: 'Unverified Address Fixture', ...account } })
      const first = { ...gatewayHeaders('198.51.100.7'), [CUSTOMER_AUTH_RATE_IP_HEADER]: '198.51.100.7' }
      const second = { ...gatewayHeaders('203.0.113.7', 'invalid-bearer-not-from-gateway'), [CUSTOMER_AUTH_RATE_IP_HEADER]: '203.0.113.7' }
      expect((await send('sign-in', account, first)).status).toBe(200)
      expect((await send('sign-in', account, second)).status).toBe(429)
    }, { expressMax: 1 })
  })
})

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { betterAuth } from 'better-auth'
import { memoryAdapter } from 'better-auth/adapters/memory'
import { dash } from '@better-auth/infra'
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { createCustomerAuthCountryVerifier, customerAuthLocation } from '../../../src/domains/auth/utils/customerAuthLocation.js'

const identity = { teamSlug: 'fixture', teamId: 'team_fixture', projectName: 'shop', projectId: 'prj_fixture' }
const issuer = 'https://oidc.vercel.com/fixture'
const subject = 'owner:fixture:project:shop:environment:production'
const audience = 'https://vercel.com/fixture'
const userAgent = 'Fixture Safari on iPhone'
let keys, keySet, verifyCountry

beforeAll(async () => {
  keys = await generateKeyPair('RS256', { extractable: true })
  const jwk = await exportJWK(keys.publicKey)
  keySet = createLocalJWKSet({ keys: [{ ...jwk, kid: 'fixture' }] })
  verifyCountry = createCustomerAuthCountryVerifier(JSON.stringify(identity), () => keySet)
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

function metadata(token, country = 'US') {
  return new Headers({ 'x-shop-auth-country': country, ...(token ? { 'x-shop-auth-country-proof': token } : {}) })
}

describe('verified country hint for Better Auth', () => {
  it('accepts only the pinned production workload and resolves a display name', async () => {
    expect(await verifyCountry(metadata(await proof()))).toEqual({ country: 'United States', countryCode: 'US' })
    expect(await verifyCountry(metadata(await proof({ iss: 'https://oidc.vercel.com' }), 'CA')))
      .toEqual({ country: 'Canada', countryCode: 'CA' })
  })

  it('omits country without proof, with irrelevant proof, or with unknown country', async () => {
    const signed = await proof()
    expect(await verifyCountry(metadata())).toBeUndefined()
    expect(await verifyCountry(metadata('not-a-token'))).toBeUndefined()
    expect(await verifyCountry(metadata(signed, 'ZZ'))).toBeUndefined()
    for (const claims of [{ project_id: 'prj_other' }, { owner_id: 'team_other' }, { aud: 'https://vercel.com/other' }, { environment: 'preview' }]) {
      expect(await verifyCountry(metadata(await proof(claims)))).toBeUndefined()
    }
    const expired = Math.floor(Date.now() / 1000) - 30
    expect(await verifyCountry(metadata(await proof({}, { issuedAt: expired - 60, expiry: expired })))).toBeUndefined()
    const disabled = createCustomerAuthCountryVerifier(undefined, () => { throw new Error('Unconfigured verification must not initialize') })
    expect(await disabled(metadata(signed))).toBeUndefined()
  })

  it('delivers fresh signup and sign-in events with country/device through the pinned Dash plugin', async () => {
    const events = []
    vi.stubGlobal('fetch', vi.fn(async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input)
      if (url.href !== 'https://dash.fixture.test/events/track') throw new Error('Unexpected provider request in isolated test')
      events.push(input instanceof Request && !init?.body ? await input.json() : JSON.parse(init.body))
      return Response.json({ ok: true })
    }))
    const auth = betterAuth({
      baseURL: 'http://localhost:3000',
      basePath: '/api/customer-auth',
      secret: 'fixture-signing-secret-not-for-any-deployment',
      database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
      emailAndPassword: { enabled: true },
      plugins: [dash({ apiUrl: 'https://dash.fixture.test', apiKey: 'dash-fixture-only' }), customerAuthLocation(verifyCountry)],
    })
    const token = await proof()
    const body = { email: 'session-hint@example.test', password: 'fixture-only-password-123' }
    const request = (action, verified) => auth.handler(new Request(`http://localhost:3000/api/customer-auth/${action}/email`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json', 'user-agent': userAgent,
        'x-shop-auth-country': verified ? 'US' : 'CA',
        'x-forwarded-for': '192.0.2.41', 'cf-ipcountry': 'CA',
        ...(verified ? { 'x-shop-auth-country-proof': token } : {}),
      },
      body: JSON.stringify(action === 'sign-up' ? { name: 'Session Hint', ...body } : body),
    }))
    for (const action of ['sign-up', 'sign-in']) expect((await request(action, true)).status).toBe(200)
    expect((await request('sign-in', false)).status).toBe(200)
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
})

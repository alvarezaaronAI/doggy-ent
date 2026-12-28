import { once } from 'node:events'
import express from 'express'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getAdminFromRequest: vi.fn(),
  listAdminAccounts: vi.fn(),
  inviteAdmin: vi.fn(),
  revokeAdminInvitation: vi.fn(),
  acceptAdminInvitation: vi.fn(),
}))

vi.mock('../../../src/domains/auth/services/auth.service.js', () => ({
  getAdminFromRequest: mocks.getAdminFromRequest,
}))
vi.mock('../../../src/domains/auth/services/adminAccounts.service.js', () => ({
  listAdminAccounts: mocks.listAdminAccounts,
  inviteAdmin: mocks.inviteAdmin,
  revokeAdminInvitation: mocks.revokeAdminInvitation,
  acceptAdminInvitation: mocks.acceptAdminInvitation,
}))

const secret = 'synthetic-admin-account-gateway-fixture-only'
const trustedOrigin = 'http://localhost:5173'
const adminCookie = 'doggy-admin.session_token=fixture'
const admin = { id: 'fixture-admin', role: 'ADMIN', email: 'admin@example.test', name: 'Fixture Admin' }
const invitee = { email: 'invitee@example.test', code: 'a'.repeat(48) }
const endpoints = [
  { method: 'GET', path: '/api/admin/accounts', service: mocks.listAdminAccounts, status: 200 },
  {
    method: 'POST', path: '/api/admin/accounts/invitations', service: mocks.inviteAdmin, status: 201,
    body: { ...invitee, name: 'Fixture Invitee', currentPassword: 'fixture-password-only' },
  },
  {
    method: 'POST', path: '/api/admin/accounts/invitations/revoke', service: mocks.revokeAdminInvitation, status: 200,
    body: { id: 'e56e89ca-b76e-471f-918b-86a540c59f10' },
  },
  {
    method: 'POST', path: '/api/auth/accept-invitation', service: mocks.acceptAdminInvitation, status: 201,
    body: { ...invitee, password: 'fixture-password-only' }, acceptance: true,
  },
]
let server, baseUrl

beforeAll(async () => {
  const { default: router } = await import('../../../src/domains/auth/routes/adminAccounts.routes.js')
  const app = express()
  app.use(express.json())
  app.use(router)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('ADMIN_GATEWAY_REQUIRED', 'true')
  vi.stubEnv('ADMIN_GATEWAY_SECRET', secret)
  vi.stubEnv('CLIENT_URL', trustedOrigin)
  vi.stubEnv('FRONTEND_URL', '')
  vi.stubEnv('CUSTOMER_STOREFRONT_ALT_URL', undefined)
  mocks.getAdminFromRequest.mockImplementation(async req => req.headers.cookie === adminCookie ? admin : null)
  for (const { service } of endpoints) service.mockResolvedValue({})
})

afterEach(() => vi.unstubAllEnvs())
afterAll(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
})

function send(endpoint, {
  gateway = secret, cookie, origin = trustedOrigin, contentType = 'application/json',
} = {}) {
  const headers = {}
  if (gateway) headers['x-shop-admin-gateway'] = gateway
  if (cookie) headers.Cookie = cookie
  if (endpoint.body) {
    if (origin) headers.Origin = origin
    if (contentType) headers['Content-Type'] = contentType
  }
  return fetch(baseUrl + endpoint.path, {
    method: endpoint.method,
    headers,
    body: endpoint.body ? JSON.stringify(endpoint.body) : undefined,
  })
}

describe.each(endpoints)('$method $path', endpoint => {
  const cookie = endpoint.acceptance ? undefined : adminCookie

  it('requires the gateway before checking sessions or calling the service', async () => {
    for (const gateway of [null, 'incorrect-synthetic-gateway-fixture-only']) {
      const response = await send(endpoint, { gateway, cookie })
      expect(response.status).toBe(403)
      expect(response.headers.get('cache-control')).toBe('no-store')
    }
    expect(mocks.getAdminFromRequest).not.toHaveBeenCalled()
    expect(endpoint.service).not.toHaveBeenCalled()
  })

  it('fails closed in production when the gateway is not required', async () => {
    for (const flag of [undefined, 'false']) {
      vi.stubEnv('ADMIN_GATEWAY_REQUIRED', flag)
      const response = await send(endpoint, { gateway: null, cookie })
      expect(response.status).toBe(403)
    }
    expect(mocks.getAdminFromRequest).not.toHaveBeenCalled()
    expect(endpoint.service).not.toHaveBeenCalled()
  })

  it(endpoint.acceptance ? 'accepts without an existing admin session' : 'allows a valid admin session', async () => {
    const response = await send(endpoint, { cookie })
    expect(response.status).toBe(endpoint.status)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({ success: true })
    const args = [...(endpoint.acceptance ? [] : [admin.id]), ...(endpoint.body ? [endpoint.body] : [])]
    expect(endpoint.service.mock.calls).toEqual([args])
    if (endpoint.acceptance) expect(mocks.getAdminFromRequest).not.toHaveBeenCalled()
    else expect(mocks.getAdminFromRequest).toHaveBeenCalledOnce()
  })

  if (!endpoint.acceptance) {
    it('denies missing and unrecognized admin sessions even with the gateway', async () => {
      for (const cookie of [undefined, 'doggy-admin.session_token=unrecognized']) {
        const response = await send(endpoint, { cookie })
        expect(response.status).toBe(401)
        expect(response.headers.get('cache-control')).toBe('no-store')
      }
      expect(mocks.getAdminFromRequest).toHaveBeenCalledTimes(2)
      expect(endpoint.service).not.toHaveBeenCalled()
    })
  }

  if (endpoint.method === 'POST') {
    it('rejects missing or untrusted origins before calling the service', async () => {
      for (const origin of [null, 'null', 'http://localhost:5174']) {
        expect((await send(endpoint, { origin, cookie })).status).toBe(403)
      }
      expect(endpoint.service).not.toHaveBeenCalled()
    })

    it('rejects a non-JSON request even from the trusted origin', async () => {
      const response = await send(endpoint, { cookie, contentType: 'text/plain' })
      expect(response.status).toBe(415)
      expect(endpoint.service).not.toHaveBeenCalled()
    })
  }
})

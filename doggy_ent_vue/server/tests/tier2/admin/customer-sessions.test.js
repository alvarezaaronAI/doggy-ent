import { once } from 'node:events'
import express from 'express'
import { betterAuth } from 'better-auth'
import { memoryAdapter } from 'better-auth/adapters/memory'
import { hashPassword } from 'better-auth/crypto'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  list: vi.fn(), transaction: vi.fn(), lock: vi.fn(), remove: vi.fn(), audit: vi.fn(),
}))
vi.mock('../../../src/db/prisma.js', () => ({
  prisma: { user: { findUnique: db.list }, $transaction: db.transaction },
}))
vi.mock('../../../src/domains/auth/services/auth.service.js', () => ({
  getAdminFromRequest: async req => req.headers.cookie === 'staff=fixture'
    ? { id: 'real-staff-actor', role: 'ADMIN' }
    : null,
}))
vi.mock('../../../src/domains/auth/services/customerAuth.service.js', () => ({ customerAuth: {} }))

import customers from '../../../src/domains/customers/routes/adminCustomers.routes.js'

let server, url, store
const now = new Date()
const future = new Date(now.getTime() + 60_000)
const customerId = 'customer-1'
const fixtureRows = [customerId, customerId, 'other-user'].map(userId => ({ userId }))
beforeAll(async () => {
  const app = express()
  app.use(express.json())
  app.use('/api/admin/customers', customers)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = `http://127.0.0.1:${server.address().port}/api/admin/customers`
})
afterAll(async () => {
  vi.unstubAllEnvs()
  if (server) await new Promise(resolve => server.close(resolve))
})
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('ADMIN_GATEWAY_REQUIRED', 'false')
  store = { session: [...fixtureRows] }
  db.lock.mockResolvedValue([{ id: customerId }])
  db.transaction.mockImplementation(async operation => {
    const pending = [...store.session]
    const result = await operation({
      $queryRaw: db.lock,
      session: { deleteMany: db.remove.mockImplementation(async ({ where: { userId } }) => {
        for (let i = pending.length - 1; i >= 0; i--) {
          if (pending[i].userId === userId) pending.splice(i, 1)
        }
        return { count: store.session.length - pending.length }
      }) },
      customerAccountEvent: { create: db.audit },
    })
    store.session = pending
    return result
  })
})

function request(id = customerId, body) {
  return fetch(`${url}/${id}/sessions${body === undefined ? '' : '/revoke-all'}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Cookie: 'staff=fixture', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

it('queries only unexpired customer sessions and projects only dates and known browser families', async () => {
  db.list.mockResolvedValue({ sessions: [
    { createdAt: now, expiresAt: future, userAgent: 'Chrome/123 Safari/1 Edg/123', ipAddress: '192.0.2.1', token: 'fixture', id: 'private-session-id' },
    { createdAt: now, expiresAt: future, userAgent: null },
    { createdAt: now, expiresAt: future, userAgent: 'private-unknown-client' },
  ] })
  const response = await request()
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({
    success: true,
    result: ['Edge', null, null].map(browser => ({ createdAt: now.toISOString(), expiresAt: future.toISOString(), browser })),
  })
  expect(db.list).toHaveBeenCalledExactlyOnceWith({
    where: { id: customerId, role: 'CUSTOMER' },
    select: { sessions: {
      where: { expiresAt: { gt: expect.any(Date) }, user: { role: 'CUSTOMER' } },
      select: { createdAt: true, expiresAt: true, userAgent: true },
      orderBy: { createdAt: 'desc' },
    } },
  })
})

it('rejects missing or non-customer targets on both routes before deleting or auditing', async () => {
  db.list.mockResolvedValue(null)
  db.lock.mockResolvedValue([])
  expect((await request('staff-target')).status).toBe(404)
  expect((await request('staff-target', { confirm: true })).status).toBe(404)
  expect(db.lock.mock.calls[0][0].join('?')).toMatch(/"role" = 'CUSTOMER'\s+FOR UPDATE/)
  expect(db.lock.mock.calls[0][1]).toBe('staff-target')
  expect(db.remove).not.toHaveBeenCalled()
  expect(db.audit).not.toHaveBeenCalled()
})

it('requires confirmation and atomically deletes only the target sessions with the authenticated audit actor', async () => {
  expect((await request(customerId, { confirm: 'true' })).status).toBe(400)
  expect(db.transaction).not.toHaveBeenCalled()
  const response = await request(customerId, { confirm: true, actorId: 'ignored', customerId: 'other-user' })
  expect(await response.json()).toEqual({ success: true, result: { revokedCount: 2 } })
  expect(db.transaction).toHaveBeenCalledExactlyOnceWith(expect.any(Function), { isolationLevel: 'ReadCommitted' })
  expect(db.lock).toHaveBeenCalledBefore(db.remove)
  expect(db.remove).toHaveBeenCalledExactlyOnceWith({ where: { userId: customerId } })
  expect(db.remove).toHaveBeenCalledBefore(db.audit)
  expect(db.audit).toHaveBeenCalledExactlyOnceWith({ data: {
    userId: customerId, type: 'ACCOUNT_SESSIONS_REVOKED', message: 'Staff revoked all customer sessions.',
    changedByType: 'ADMIN', changedBy: 'real-staff-actor', metadata: { revokedCount: 2 },
  } })
  expect(store.session).toEqual([{ userId: 'other-user' }])
  expect(await (await request(customerId, { confirm: true })).json()).toEqual({ success: true, result: { revokedCount: 0 } })
})

it('does not report success or commit session deletion when the audit write fails', async () => {
  db.audit.mockRejectedValue(new Error('private audit failure'))
  const response = await request(customerId, { confirm: true })
  expect(response.status).toBe(500)
  expect(await response.json()).toEqual({ success: false, message: 'Unable to sign out customer sessions.' })
  expect(store.session).toEqual(fixtureRows)
})

it('invalidates existing Better Auth cookies without preventing a fresh customer sign-in', async () => {
  const password = 'isolated-fixture-password'
  const email = 'customer@example.test'
  store = {
    user: [{ id: customerId, email, name: 'Fixture Customer', emailVerified: true, createdAt: now, updatedAt: now }],
    account: [{ id: 'account-1', accountId: customerId, userId: customerId, providerId: 'credential', password: await hashPassword(password), createdAt: now, updatedAt: now }],
    session: [],
    verification: [],
  }
  const auth = betterAuth({
    baseURL: 'http://localhost:3000', secret: 'synthetic-customer-test-secret-not-for-deployment',
    database: memoryAdapter(store), emailAndPassword: { enabled: true },
  })
  async function signIn() {
    const { headers } = await auth.api.signInEmail({ body: { email, password }, returnHeaders: true })
    return headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
  }
  const sessionFor = Cookie => auth.api.getSession({ headers: new Headers({ Cookie }) })
  const [first, second] = [await signIn(), await signIn()]
  expect((await sessionFor(first)).user.id).toBe(customerId)
  expect((await sessionFor(second)).user.id).toBe(customerId)
  expect((await request(customerId, { confirm: true })).status).toBe(200)
  expect(await sessionFor(first)).toBeNull()
  expect(await sessionFor(second)).toBeNull()
  expect((await sessionFor(await signIn())).user.id).toBe(customerId)
})

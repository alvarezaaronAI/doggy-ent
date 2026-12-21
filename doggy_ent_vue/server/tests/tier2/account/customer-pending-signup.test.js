import { once } from 'node:events'
import express from 'express'
import { hashPassword } from 'better-auth/crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const fixture = vi.hoisted(() => ({
  db: { user: [], session: [], account: [], verification: [] },
  send: vi.fn(async () => ({ status: 'SENT' })),
  sender: vi.fn(() => true),
}))
vi.mock('better-auth/adapters/prisma', async () => {
  const { memoryAdapter } = await import('better-auth/adapters/memory')
  return { prismaAdapter: () => memoryAdapter(fixture.db) }
})
vi.mock('../../../src/db/prisma.js', () => ({
  prisma: {
    user: { findUnique: async ({ where }) => fixture.db.user.find(u => u.id === where.id) ?? null },
    customerProfile: { upsert: async () => null },
    customerNotificationPreference: { upsert: async () => null },
    customerAccountEvent: { create: async () => null },
  },
}))
vi.mock('../../../src/domains/emails/services/emailProvider.service.js', () => ({
  queueEmail: fixture.send,
  hasCustomerVerificationSender: fixture.sender,
  getEmailProviderStatus: () => ({ live: true }),
}))

let server, base, verification
const email = 'pending-fixture@example.test'
const password = 'fixture-account-passphrase'
const alternate = 'https://brand.example.test'
const unrelatedTrusted = 'https://admin.example.test'
const signup = (address = email) => ({ name: 'Fixture Customer', email: address, password })
const sessionCookie = response => response.headers.getSetCookie()
  .find(cookie => cookie.includes('better-auth.session_token='))?.split(';')[0]

async function request(path, body, cookie, origin) {
  return fetch(base + '/api/customer-auth/' + path, {
    method: body ? 'POST' : 'GET',
    redirect: 'manual',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...(origin ? { Origin: origin } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
}

beforeAll(async () => {
  const app = express()
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port
  vi.stubEnv('BETTER_AUTH_URL', base)
  vi.stubEnv('BETTER_AUTH_SECRET', 'pending-fixture-signing-key-only-for-local-testing')
  vi.stubEnv('BETTER_AUTH_API_KEY', '')
  vi.stubEnv('FRONTEND_URL', base)
  vi.stubEnv('CLIENT_URL', unrelatedTrusted)
  vi.stubEnv('CUSTOMER_STOREFRONT_ALT_URL', alternate)
  vi.stubEnv('CUSTOMER_VERIFICATION_REQUIRED_FROM', '2026-01-01T00:00:00.000Z')
  const { customerAuth, getCustomerUserFromRequest } = await import('../../../src/domains/auth/services/customerAuth.service.js')
  const { requireCustomerAuth } = await import('../../../src/app/middleware/auth/requireCustomerAuth.js')
  const { boundedAuthHandler } = await import('../../../src/app/middleware/auth/boundedAuthHandler.js')
  const { default: recoveryRoutes } = await import('../../../src/domains/auth/routes/customerRecovery.routes.js')
  verification = await import('../../../src/domains/auth/utils/customerVerification.js')
  app.use('/api/customer-auth', recoveryRoutes)
  app.get('/api/customer-auth/fixture-owned', requireCustomerAuth, (req, res) => res.json({ id: req.customerUser.id }))
  app.get('/api/customer-auth/fixture-optional', async (req, res) => {
    res.json({ id: (await getCustomerUserFromRequest(req))?.id ?? null })
  })
  app.all('/api/customer-auth/*splat', boundedAuthHandler(customerAuth))
})

afterAll(async () => {
  if (server) await new Promise(resolve => server.close(resolve))
  vi.unstubAllEnvs()
})

describe('customer-only verified signup', () => {
  it('holds new signup, then verifies the proof without silently creating a session', async () => {
    const created = await request('sign-up/email', signup())
    expect(created.status).toBe(200)
    expect(created.headers.get('set-cookie')).toBeNull()
    expect(await created.json()).toMatchObject({ verificationPending: true, user: { emailVerified: false } })
    expect(fixture.send).toHaveBeenCalledTimes(1)
    const mail = fixture.send.mock.calls[0][0]
    expect(mail.event).toBe('ACCOUNT_VERIFICATION')
    const url = new URL(mail.actionUrl)
    expect(url.origin + url.pathname).toBe(base + '/account/verify-email')
    expect(url.search).toBe('')
    const proof = new URLSearchParams(url.hash.slice(1)).get('token')
    expect(verification.isCustomerVerificationToken(proof)).toBe(true)

    const badPassword = await request('sign-in/email', { email, password: 'incorrect-fixture-password' })
    expect(badPassword.status).toBe(401)
    const pending = await request('sign-in/email', { email, password })
    expect(pending.status).toBe(403)
    expect(await pending.json()).toMatchObject({ code: 'EMAIL_NOT_VERIFIED' })
    expect(pending.headers.get('set-cookie')).toBeNull()
    expect((await request('confirm-email', { token: 'invalid' })).status).toBe(400)

    const rejected = await request('confirm-email', { token: proof.replace(/\.[\w-]+$/, '.definitely-invalid') })
    expect(rejected.status).toBe(400)
    const confirmed = await request('confirm-email', { token: proof, callbackURL: 'https://invalid.example' })
    expect(confirmed.status).toBe(200)
    expect(confirmed.headers.get('set-cookie')).toBeNull()
    expect(await confirmed.json()).toEqual({ verified: true })

    const signed = await request('sign-in/email', { email, password })
    expect(signed.status).toBe(200)
    const cookie = sessionCookie(signed)
    expect(cookie).toBeTruthy()
    expect(await (await request('get-session', undefined, cookie)).json()).toMatchObject({ user: { emailVerified: true } })
  })

  it('does not change access for before-cutoff accounts or staff', () => {
    expect(verification.requiresCustomerEmailVerification({ role: 'CUSTOMER', createdAt: '2025-12-31T23:59:59.999Z', emailVerified: false })).toBe(false)
    expect(verification.requiresCustomerEmailVerification({ role: 'ADMIN', createdAt: new Date(), emailVerified: false })).toBe(false)
  })

  it('carries only the checkout destination and protected draft key through signup and resend', async () => {
    const address = 'checkout-signup@example.test'
    const key = '7e'.repeat(32)
    const callbackURL = '/checkout#draft=' + key
    fixture.send.mockClear()
    expect((await request('sign-up/email', { ...signup(address), callbackURL })).status).toBe(200)
    function verifyLink(index) {
      const url = new URL(fixture.send.mock.calls[index][0].actionUrl)
      expect(url.origin + url.pathname).toBe(base + '/account/verify-email')
      expect(url.search).toBe('?next=checkout')
      expect(url.toString().split('#')[0]).not.toContain(key)
      expect(new URLSearchParams(url.hash.slice(1)).get('draft')).toBe(key)
    }
    verifyLink(0)
    expect((await request('send-verification-email', { email: address, callbackURL })).status).toBe(202)
    await vi.waitFor(() => expect(fixture.send).toHaveBeenCalledTimes(2))
    verifyLink(1)
    expect((await request('send-verification-email', { email: address, callbackURL: 'https://example.test/checkout' })).status).toBe(202)
    await vi.waitFor(() => expect(fixture.send).toHaveBeenCalledTimes(3))
    const fallback = new URL(fixture.send.mock.calls[2][0].actionUrl)
    expect(fallback.search).toBe('')
    expect(new URLSearchParams(fallback.hash.slice(1)).has('draft')).toBe(false)
  })

  it('fails before account creation when the configured sender cannot deliver', async () => {
    fixture.sender.mockReturnValueOnce(false)
    const unavailable = await request('sign-up/email', signup('uncreated@example.test'))
    expect(unavailable.status).toBe(503)
    expect(fixture.db.user.some(user => user.email === 'uncreated@example.test')).toBe(false)
  })

  it('keeps checkout signup and resend on the approved alternate storefront', async () => {
    const address = 'branded-checkout@example.test'
    const draft = '8a'.repeat(32)
    const callbackURL = '/checkout#draft=' + draft
    fixture.send.mockClear()
    expect((await request('sign-up/email', { ...signup(address), callbackURL }, undefined, alternate)).status).toBe(200)
    expect((await request('send-verification-email', { email: address, callbackURL }, undefined, alternate)).status).toBe(202)
    await vi.waitFor(() => expect(fixture.send).toHaveBeenCalledTimes(2))
    for (const [mail] of fixture.send.mock.calls) {
      const link = new URL(mail.actionUrl)
      expect(link.origin).toBe(alternate)
      expect(link.pathname + link.search).toBe('/account/verify-email?next=checkout')
      expect(new URLSearchParams(link.hash.slice(1)).get('draft')).toBe(draft)
    }
    expect((await request('send-verification-email', { email: address }, undefined, unrelatedTrusted)).status).toBe(202)
    await vi.waitFor(() => expect(fixture.send).toHaveBeenCalledTimes(3))
    expect(new URL(fixture.send.mock.calls[2][0].actionUrl).origin).toBe(base)
  })
})

describe('storefront customer role boundary', () => {
  it('rejects valid scrypt staff credentials without creating a storefront session', async () => {
    const id = 'scrypt-staff-fixture'
    const address = id + '@example.test'
    const now = new Date()
    fixture.db.user.push({ id, email: address, name: 'Staff Fixture', role: 'ADMIN', status: 'ACTIVE',
      emailVerified: true, createdAt: now, updatedAt: now })
    fixture.db.account.push({ id: 'staff-credential', userId: id, accountId: id, providerId: 'credential',
      password: await hashPassword(password), createdAt: now, updatedAt: now })
    const response = await request('sign-in/email', { email: address, password })
    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({ code: 'INVALID_EMAIL_OR_PASSWORD' })
    expect(response.headers.getSetCookie()).toEqual([])
    expect(fixture.db.session.some(session => session.userId === id)).toBe(false)
  })

  it('accepts a customer session but ignores the same session once the persisted role is staff', async () => {
    const address = 'role-boundary-fixture@example.test'
    expect((await request('sign-up/email', signup(address))).status).toBe(200)
    const user = fixture.db.user.find(candidate => candidate.email === address)
    user.emailVerified = true
    const signIn = await request('sign-in/email', { email: address, password })
    expect(signIn.status).toBe(200)
    const cookie = sessionCookie(signIn)
    expect(await (await request('get-session', undefined, cookie)).json()).toMatchObject({ user: { id: user.id, role: 'CUSTOMER' } })
    expect(await (await request('fixture-owned', undefined, cookie)).json()).toEqual({ id: user.id })
    expect(await (await request('fixture-optional', undefined, cookie)).json()).toEqual({ id: user.id })
    expect((await request('update-user', { name: 'Updated Customer' }, cookie)).status).toBe(200)

    user.role = 'ADMIN'
    const before = structuredClone(fixture.db)
    const session = await request('get-session', undefined, cookie)
    expect(session.status).toBe(200)
    expect(await session.json()).toBeNull()
    expect((await request('fixture-owned', undefined, cookie)).status).toBe(401)
    expect(await (await request('fixture-optional', undefined, cookie)).json()).toEqual({ id: null })
    for (const [path, body] of [
      ['list-accounts', undefined],
      ['update-user', { name: 'Rejected Change' }],
      ['change-password', { currentPassword: password, newPassword: 'fixture-replacement-password' }],
      ['revoke-sessions', {}],
    ]) {
      expect((await request(path, body, cookie)).status).toBe(401)
    }
    expect((await request('sign-out', {}, cookie)).status).toBe(200)
    expect(fixture.db).toEqual(before)
  })
})

describe('customer-only password recovery', () => {
  it('issues no reset proof or email for staff, inactive, or unknown accounts', async () => {
    const now = new Date()
    for (const [id, role, status] of [['admin-fixture', 'ADMIN', 'ACTIVE'], ['inactive-fixture', 'CUSTOMER', 'DEACTIVATED']]) {
      fixture.db.user.push({ id, role, status, email: id + '@example.test', name: id, emailVerified: true, createdAt: now, updatedAt: now })
    }
    fixture.send.mockClear()
    let expected
    for (const email of ['unknown-fixture@example.test', 'admin-fixture@example.test', 'inactive-fixture@example.test']) {
      const response = await request('request-password-reset', { email, redirectTo: base + '/account/reset-password' })
      expect(response.status).toBe(200)
      const body = await response.json()
      expected ??= body
      expect(body).toEqual(expected)
    }
    expect(fixture.send).not.toHaveBeenCalled()
    expect(fixture.db.verification.filter(proof => proof.identifier.startsWith('reset-password:'))).toEqual([])
  })

  it('rechecks role and status at redemption and retains normal single-use reset for an active customer', async () => {
    const address = 'reset-fixture@example.test'
    await request('sign-up/email', signup(address))
    const user = fixture.db.user.find(candidate => candidate.email === address)
    user.emailVerified = true
    fixture.send.mockClear()
    expect((await request('request-password-reset', {
      email: address, redirectTo: alternate + '/account/reset-password?redirect=%2Fcheckout',
    }, undefined, alternate)).status).toBe(200)
    expect(fixture.send).toHaveBeenCalledOnce()
    const mail = fixture.send.mock.calls[0][0]
    expect(mail.event).toBe('PASSWORD_RESET')
    const link = new URL(mail.actionUrl)
    expect(link.origin + link.pathname + link.search).toBe(alternate + '/account/reset-password?redirect=%2Fcheckout')
    const token = new URLSearchParams(link.hash.slice(1)).get('token')
    expect(token).toBeTruthy()
    const newPassword = 'fixture-replacement-passphrase'
    user.role = 'ADMIN'
    const credential = fixture.db.account.find(account => account.userId === user.id)
    const originalHash = credential.password
    const callback = await request('reset-password/' + token + '?callbackURL=' + encodeURIComponent(base + '/account/reset-password'))
    expect(callback.status).toBe(400)
    expect(callback.headers.get('location')).toBeNull()
    const staffReset = await request('reset-password', { token, newPassword })
    expect(staffReset.status).toBe(400)
    expect(await staffReset.json()).toMatchObject({ code: 'INVALID_TOKEN' })
    expect(fixture.db.account.find(account => account.userId === user.id).password === originalHash).toBe(true)
    user.role = 'CUSTOMER'
    user.status = 'DEACTIVATED'
    expect((await request('reset-password', { token, newPassword })).status).toBe(400)
    user.status = 'ACTIVE'
    expect((await request('sign-in/email', { email: address, password })).status).toBe(200)
    expect((await request('reset-password', { token, newPassword })).status).toBe(200)
    expect((await request('reset-password', { token, newPassword })).status).toBe(400)
    expect((await request('sign-in/email', { email: address, password })).status).toBe(401)
    expect((await request('sign-in/email', { email: address, password: newPassword })).status).toBe(200)
  })
})

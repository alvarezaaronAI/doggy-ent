import { randomBytes, randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import { hashPassword, verifyPassword } from 'better-auth/crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as provisioning from '../../../src/domains/auth/repositories/adminProvision.repository.js'
import {
  inviteAdmin, listAdminAccounts, acceptAdminInvitation, revokeAdminInvitation,
} from '../../../src/domains/auth/services/adminAccounts.service.js'

const fixtureUrl = process.env.ADMIN_ACCOUNTS_FIXTURE_URL
let db
vi.mock('../../../src/db/prisma.js', () => ({ get prisma() { return db } }))

const actor = randomUUID()
const secret = () => randomBytes(24).toString('hex')
const currentPassword = secret()
const invite = () => ({ name: 'Test Admin', email: randomUUID() + '@example.test', code: secret(), currentPassword })
const claim = ({ email, code }) => ({ email, code, password: secret() })
const pending = async email => (await listAdminAccounts(actor)).invitations.find(row => row.email === email)

describe.skipIf(!fixtureUrl)('admin invitations on disposable PostgreSQL', () => {
  beforeAll(async () => {
    const target = new URL(fixtureUrl)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname)
      || target.pathname !== '/admin_accounts_fixture') throw new Error('Use a dedicated local admin accounts fixture.')
    db = new PrismaClient({ datasourceUrl: fixtureUrl })
    const [identity] = await db.$queryRaw`SELECT current_database() AS db`
    expect(identity.db).toBe('admin_accounts_fixture')
    await db.user.create({ data: {
      id: actor, name: 'Fixture staff', email: invite().email, role: 'ADMIN',
      accounts: { create: { id: randomUUID(), accountId: actor, providerId: 'credential', password: await hashPassword(currentPassword) } },
    } })
  })
  afterAll(async () => { await db?.$disconnect() })

  it('rejects existing mixed-case customers and never overwrites them', async () => {
    const input = invite()
    const user = await db.user.create({ data: {
      id: randomUUID(), name: 'Customer', email: input.email.toUpperCase(), status: 'DEACTIVATED',
    } })
    await expect(inviteAdmin(actor, input)).rejects.toMatchObject({ status: 409 })
    expect(await db.user.findUnique({ where: { id: user.id } })).toEqual(user)
    expect(await pending(input.email)).toBeUndefined()
  })

  it('binds to one email, excludes secrets, and admits only one concurrent claim', async () => {
    const input = invite()
    const issue = await Promise.allSettled([inviteAdmin(actor, input), inviteAdmin(actor, input)])
    expect(issue.filter(r => r.status === 'fulfilled')).toHaveLength(1)
    const invitation = await pending(input.email)
    expect(Object.keys(invitation).sort()).toEqual(['createdAt', 'email', 'expiresAt', 'id', 'inviterId', 'name'])
    expect(invitation.expiresAt - Date.now()).toBeGreaterThan(23 * 3600_000)
    await expect(acceptAdminInvitation({ ...claim(input), email: invite().email })).rejects.toMatchObject({ status: 400 })
    await expect(acceptAdminInvitation({ ...claim(input), code: secret() })).rejects.toMatchObject({ status: 400 })
    const body = claim(input)
    const results = await Promise.allSettled([acceptAdminInvitation(body), acceptAdminInvitation(body)])
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1)
    expect(await pending(input.email)).toBeUndefined()
    const user = await db.user.findUnique({ where: { email: input.email }, include: { accounts: true, events: true, sessions: true } })
    expect(user).toMatchObject({ role: 'ADMIN', status: 'ACTIVE', emailVerified: false, sessions: [] })
    expect(user.accounts).toHaveLength(1)
    expect(await verifyPassword({ password: body.password, hash: user.accounts[0].password })).toBe(true)
    expect(user.events).toHaveLength(1)
    expect(user.events[0]).toMatchObject({ type: 'ADMIN_PROVISIONED', changedBy: actor })
  })

  it('does not let an expired code or a stale cancellation affect a reissue', async () => {
    const input = invite()
    await inviteAdmin(actor, input)
    const { id } = await pending(input.email)
    await db.verification.updateMany({ where: { identifier: 'staff-invitation:v1:' + id }, data: { expiresAt: new Date(0) } })
    await expect(acceptAdminInvitation(claim(input))).rejects.toMatchObject({ status: 400 })
    await inviteAdmin(actor, { ...input, code: secret() })
    await expect(revokeAdminInvitation(actor, { id })).rejects.toMatchObject({ status: 409 })
    await expect(acceptAdminInvitation(claim(input))).rejects.toMatchObject({ status: 400 })
    expect((await pending(input.email)).id).not.toBe(id)
  })

  it('rolls back consumption and the account if the provisioning transaction fails', async () => {
    const input = invite()
    await inviteAdmin(actor, input)
    const insert = provisioning.insertAdmin
    const fail = vi.spyOn(provisioning, 'insertAdmin').mockImplementationOnce(async (...args) => {
      await insert(...args)
      throw new Error('fixture failure')
    })
    try {
      await expect(acceptAdminInvitation(claim(input))).rejects.toThrow('fixture failure')
    } finally {
      fail.mockRestore()
    }
    expect(await db.user.count({ where: { email: input.email } })).toBe(0)
    expect(await pending(input.email)).toBeDefined()
  })

  it('refuses a customer collision after invitation and a deactivated inviter', async () => {
    const first = invite(), second = invite()
    await inviteAdmin(actor, first)
    await inviteAdmin(actor, second)
    await db.user.create({ data: { name: 'Customer', id: randomUUID(), email: first.email } })
    await expect(acceptAdminInvitation(claim(first))).rejects.toMatchObject({ status: 400 })
    await db.user.update({ where: { id: actor }, data: { status: 'DEACTIVATED' } })
    await expect(acceptAdminInvitation(claim(second))).rejects.toMatchObject({ status: 400 })
    expect(await db.user.count({ where: { email: { in: [first.email, second.email] }, role: 'ADMIN' } })).toBe(0)
  })
})

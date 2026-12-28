import { randomBytes } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hashPassword } from 'better-auth/crypto'
import { inviteAdmin, acceptAdminInvitation, revokeAdminInvitation } from '../../../src/domains/auth/services/adminAccounts.service.js'

const store = vi.hoisted(() => ({
  saveInvitation: vi.fn(), staffCredential: vi.fn(), findInvitation: vi.fn(),
  redeemInvitation: vi.fn(), cancelInvitation: vi.fn(),
}))
vi.mock('../../../src/domains/auth/repositories/adminAccounts.repository.js', () => store)

const actor = 'staff'
const code = randomBytes(24).toString('hex')
const email = 'person@example.test'
const currentPassword = randomBytes(18).toString('hex')
const input = { code, email, currentPassword, name: 'Example staff' }
const password = await hashPassword(currentPassword)

beforeEach(() => {
  vi.resetAllMocks()
  store.staffCredential.mockResolvedValue({ id: 'credential', password })
  store.saveInvitation.mockResolvedValue('created')
})

describe('full administrator invitation policy', () => {
  it('requires the acting staff credential and never accepts supplied privilege fields', async () => {
    await expect(inviteAdmin(actor, { ...input, role: 'ADMIN' })).rejects.toMatchObject({ status: 400 })
    await expect(inviteAdmin(actor, { ...input, code: 'short' })).rejects.toMatchObject({ status: 400 })
    await expect(inviteAdmin(actor, { ...input, currentPassword: 'not right' })).rejects.toMatchObject({ status: 403 })
    expect(store.saveInvitation).not.toHaveBeenCalled()
    await expect(acceptAdminInvitation({ code, email, password: currentPassword, userId: actor })).rejects.toMatchObject({ status: 400 })
    await expect(acceptAdminInvitation({ code, email, password: 'too short' })).rejects.toMatchObject({ status: 400 })
    expect(store.findInvitation).not.toHaveBeenCalled()
    await expect(revokeAdminInvitation(actor, { id: '' })).rejects.toMatchObject({ status: 409 })
    expect(store.cancelInvitation).not.toHaveBeenCalled()
  })

  it('normalizes the email and never returns secrets or sends plaintext credentials to storage', async () => {
    const result = await inviteAdmin(actor, { ...input, email: ' Person@Example.test ' })
    expect(result).toEqual({ expiresAt: expect.any(Date) })
    const [data] = store.saveInvitation.mock.calls[0]
    expect(data).toMatchObject({ email, inviterId: actor, digest: expect.stringMatching(/^[a-f0-9]{64}$/) })
    expect(JSON.stringify(data).includes(code) || JSON.stringify(data).includes(currentPassword)).toBe(false)
    store.findInvitation.mockResolvedValue({ value: JSON.stringify({ digest: data.digest, email }) })
    await expect(acceptAdminInvitation({ email, code: randomBytes(24).toString('hex'), password: currentPassword }))
      .rejects.toMatchObject({ status: 400 })
    expect(store.redeemInvitation).not.toHaveBeenCalled()
  })

  it('fails closed when the issuer loses access or the email collides', async () => {
    store.saveInvitation.mockResolvedValueOnce('denied')
    await expect(inviteAdmin(actor, input)).rejects.toMatchObject({ status: 403 })
    store.saveInvitation.mockRejectedValueOnce({ code: 'P2002' })
    await expect(inviteAdmin(actor, input)).rejects.toMatchObject({ status: 409 })
  })
})

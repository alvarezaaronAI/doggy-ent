import { createHash, randomUUID } from 'node:crypto'
import { prisma } from '../../../db/prisma.js'
import { insertAdmin } from './adminProvision.repository.js'

const namespace = 'staff-invitation:v1:'
// One reserved key per email; a new opaque identifier on every reissue prevents stale revocations.
const key = email => namespace + createHash('sha256').update(email).digest('hex')
const activeStaff = id => ({ id, role: 'ADMIN', status: 'ACTIVE' })
const exists = (tx, email) => tx.user.findFirst({
  where: { email: { equals: email, mode: 'insensitive' } }, select: { id: true },
})

export async function readDirectory(now) {
  const accounts = await prisma.user.findMany({
    where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' },
    select: {
      id: true, name: true, email: true, status: true, createdAt: true,
      _count: { select: { sessions: { where: { expiresAt: { gt: now } } } } },
      sessions: { take: 1, orderBy: { createdAt: 'desc' }, select: { createdAt: true } },
    },
  })
  const rows = await prisma.verification.findMany({
    where: { identifier: { startsWith: namespace }, expiresAt: { gt: now } },
    orderBy: { createdAt: 'desc' },
  })
  return {
    accounts: accounts.map(({ _count, sessions, ...account }) => ({
      ...account, sessionCount: _count.sessions, lastSessionAt: sessions[0]?.createdAt ?? null,
    })),
    invitations: rows.map(({ identifier, value, createdAt, expiresAt }) => {
      const { name, email, inviterId } = JSON.parse(value)
      return { id: identifier.slice(namespace.length), name, email, inviterId, createdAt, expiresAt }
    }),
  }
}

export function staffCredential(id) {
  return prisma.account.findFirst({
    where: { userId: id, providerId: 'credential', user: activeStaff(id) },
    select: { id: true, password: true },
  })
}

function audit(tx, actor, type, invitationId) {
  return tx.customerAccountEvent.create({ data: {
    userId: actor, type, changedByType: 'ADMIN', changedBy: actor, metadata: { invitationId },
  } })
}

export function saveInvitation({ inviterId, credential, email, name, digest, expiresAt }) {
  return prisma.$transaction(async tx => {
    const verified = await tx.account.findFirst({
      where: { id: credential.id, password: credential.password, user: activeStaff(inviterId) },
      select: { id: true },
    })
    if (!verified) return 'denied'
    if (await exists(tx, email)) return 'taken'
    const id = key(email)
    const invitationId = randomUUID()
    await tx.verification.deleteMany({ where: { id, expiresAt: { lte: new Date() } } })
    await tx.verification.create({ data: {
      id, identifier: namespace + invitationId, expiresAt,
      value: JSON.stringify({ email, name, inviterId, digest }),
    } })
    await audit(tx, inviterId, 'ADMIN_INVITATION_CREATED', invitationId)
    return 'created'
  })
}

export function cancelInvitation(actor, invitationId) {
  return prisma.$transaction(async tx => {
    const result = await tx.verification.deleteMany({ where: { identifier: namespace + invitationId } })
    if (!result.count) return false
    await audit(tx, actor, 'ADMIN_INVITATION_REVOKED', invitationId)
    return true
  })
}

export function findInvitation(email) {
  return prisma.verification.findFirst({
    where: { id: key(email), identifier: { startsWith: namespace }, expiresAt: { gt: new Date() } },
  })
}

export function redeemInvitation(invitation, passwordHash) {
  const { name, email, inviterId } = JSON.parse(invitation.value)
  return prisma.$transaction(async tx => {
    if (!await tx.user.findFirst({ where: activeStaff(inviterId), select: { id: true } })) return false
    if (await exists(tx, email)) return false
    // Compare and consume in the account transaction. Cancellation, expiry or a concurrent claim wins.
    const { count } = await tx.verification.deleteMany({ where: {
      id: key(email), identifier: invitation.identifier, value: invitation.value, expiresAt: { gt: new Date() },
    } })
    if (count !== 1) return false
    await insertAdmin(tx, {
      name, email, passwordHash,
      event: {
        type: 'ADMIN_PROVISIONED', changedByType: 'ADMIN', changedBy: inviterId,
        message: 'Admin accepted a one-time staff invitation.',
        metadata: { invitationId: invitation.identifier.slice(namespace.length) },
      },
    })
    return true
  })
}

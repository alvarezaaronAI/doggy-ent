import { timingSafeEqual } from 'node:crypto'
import { prisma } from '../../../db/prisma.js'
import { requireEditable, studioError } from '../validators/contentStudio.validator.js'

const INVITE_ID = 1
const IMAGE_CAPACITY_BYTES = 64 * 1024 * 1024
const itemSelect = {
  id: true, kind: true, text: true, width: true, height: true,
  revision: true, status: true, feedback: true, updatedAt: true,
}
const writeSelect = { kind: true, revision: true, status: true, byteSize: true }
const expirySelect = { expiresAt: true }

export const listItems = ids => prisma.contentStudioItem.findMany({
  where: { id: { in: ids } }, select: itemSelect, orderBy: { id: 'asc' },
})
export const findWriteState = (id, client = prisma) => client.contentStudioItem.findUnique({ where: { id }, select: writeSelect })

export function findImage(id, revision) {
  const findBytes = client => client.contentStudioImage.findUnique({ where: { itemId: id }, select: { bytes: true } })
  if (revision === undefined) return findBytes(prisma)
  // Keep the revision check and blob read on the same snapshot even during replacement or review.
  return prisma.$transaction(async tx => {
    const item = await tx.contentStudioItem.findUnique({ where: { id }, select: { revision: true } })
    if (!item) return null
    if (item.revision !== revision) throw studioError(409, 'This draft changed. Refresh and try again.')
    return findBytes(tx)
  }, { isolationLevel: 'RepeatableRead' })
}

export async function getInviteExpiry(client = prisma) {
  const invite = await client.contentStudioInvite.findUnique({ where: { id: INVITE_ID }, select: expirySelect })
  return invite && invite.expiresAt.getTime() > Date.now() ? invite.expiresAt : null
}

export async function requirePartnerInvite(digest, client = prisma) {
  const invite = await client.contentStudioInvite.findUnique({
    where: { id: INVITE_ID },
    select: { tokenHash: true, expiresAt: true },
  })
  if (!invite || invite.expiresAt.getTime() <= Date.now() || !timingSafeEqual(digest, invite.tokenHash)) {
    throw studioError(401, 'A valid Content Studio invite is required.')
  }
  return invite.expiresAt
}

export function replaceInvite(tokenHash, expiresAt) {
  return prisma.contentStudioInvite.upsert({
    where: { id: INVITE_ID },
    create: { id: INVITE_ID, tokenHash, expiresAt },
    update: { tokenHash, expiresAt },
    select: expirySelect,
  })
}

export const revokeInvite = () => prisma.contentStudioInvite.deleteMany({ where: { id: INVITE_ID } })

export async function storeItem({ id, kind, revision, content, inviteDigest }) {
  const { bytes, ...fields } = content
  const byteSize = bytes?.length ?? 0
  const data = { ...fields, byteSize, status: 'submitted', feedback: '' }
  // Reading the aggregate and replacing bytes in one serializable transaction bounds concurrent uploads.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(async tx => {
        if (inviteDigest) await requirePartnerInvite(inviteDigest, tx)
        const existing = await findWriteState(id, tx)
        requireEditable(existing, kind, revision, Boolean(inviteDigest))

        if (kind === 'image') {
          const { _sum } = await tx.contentStudioItem.aggregate({ _sum: { byteSize: true } })
          if ((_sum.byteSize ?? 0) - (existing?.byteSize ?? 0) + byteSize > IMAGE_CAPACITY_BYTES) {
            throw studioError(413, 'Content Studio image storage is full. Try a smaller image.')
          }
        }

        if (!revision) {
          await tx.contentStudioItem.create({
            data: { ...data, id, kind, ...(bytes ? { image: { create: { bytes } } } : {}) },
            select: { id: true },
          })
          return
        }

        const updated = await tx.contentStudioItem.updateMany({
          where: { id, kind, revision, ...(inviteDigest ? { status: { not: 'approved' } } : {}) },
          data: { ...data, revision: { increment: 1 } },
        })
        if (updated.count !== 1) throw studioError(409, 'This draft changed. Refresh and try again.')
        if (bytes) await tx.contentStudioImage.update({ where: { itemId: id }, data: { bytes }, select: { itemId: true } })
      }, { isolationLevel: 'Serializable' })
    } catch (error) {
      if (error.code === 'P2002' || (error.code === 'P2034' && attempt === 2)) {
        throw studioError(409, 'This draft changed. Refresh and try again.')
      }
      if (error.code !== 'P2034') throw error
    }
  }
}

export async function reviewItem(id, kind, { revision, status, feedback }) {
  const updated = await prisma.contentStudioItem.updateMany({
    where: { id, kind, revision },
    data: { status, feedback, revision: { increment: 1 } },
  })
  if (updated.count !== 1) throw studioError(409, 'This draft changed. Refresh and try again.')
}

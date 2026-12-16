import { prisma } from '../../../db/prisma.js'

export function findAppleOwner(userId) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true, emailVerified: true, role: true, status: true,
      accounts: { where: { providerId: 'apple' }, select: { accountId: true } },
    },
  })
}

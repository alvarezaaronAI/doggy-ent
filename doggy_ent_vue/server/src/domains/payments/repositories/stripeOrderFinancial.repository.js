import { prisma } from '../../../db/prisma.js'

const select = {
  id: true, stripePaymentIntentId: true, total: true, currency: true, updatedAt: true,
  stripeFinancialSnapshot: true, stripeFinancialRevision: true,
}

export function findStripeFinancialOrder({ orderId, paymentIntentId }) {
  return prisma.order.findUnique({ where: orderId ? { id: orderId } : { stripePaymentIntentId: paymentIntentId }, select })
}

export async function saveStripeOrderFinancial(order, stripeFinancialSnapshot) {
  const updated = await prisma.order.updateMany({
    where: { id: order.id, stripePaymentIntentId: order.stripePaymentIntentId, stripeFinancialRevision: order.stripeFinancialRevision, updatedAt: order.updatedAt },
    // Financial refreshes must not invalidate existing order-email dedupe identities.
    data: { stripeFinancialSnapshot, stripeFinancialRevision: { increment: 1 }, updatedAt: order.updatedAt },
  })
  return updated.count === 1
}

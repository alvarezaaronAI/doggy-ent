import { prisma } from '../../../db/prisma.js'
import { EMAIL_EVENTS } from '../constants/emailEvents.constants.js'

export const RESEND_BUDGET = { daily: 80, monthly: 2400, resetHeadroom: 10, verificationCooldownMs: 60_000 }

export function resendBudgetDecision({ day, month, recentVerification, units, event }) {
  if (recentVerification && event === EMAIL_EVENTS.ACCOUNT_VERIFICATION) return 'VERIFICATION_COOLDOWN'
  const headroom = event === EMAIL_EVENTS.PASSWORD_RESET ? 0 : RESEND_BUDGET.resetHeadroom
  return Number(day) + units > RESEND_BUDGET.daily - headroom
    || Number(month) + units > RESEND_BUDGET.monthly - headroom ? 'RESEND_BUDGET_REACHED' : null
}

export async function reserveResendBudget(delivery, units) {
  if (!Number.isSafeInteger(units) || units < 1) throw new Error('Invalid email budget reservation.')
  return prisma.$transaction(async tx => {
    // Serialize the check and reservation across workers; keep provider IO outside the transaction.
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(638022311)`
    const now = new Date()
    const at = now.toISOString()
    const dayStart = `${at.slice(0, 10)}T00:00:00.000Z`
    const monthStart = `${at.slice(0, 7)}-01T00:00:00.000Z`
    const cooldownStart = new Date(now.getTime() - RESEND_BUDGET.verificationCooldownMs).toISOString()
    const [usage] = await tx.$queryRaw`
      SELECT COALESCE(SUM(("metadata"->'resendUsage'->>'units')::integer)
        FILTER (WHERE "metadata"->'resendUsage'->>'at' >= ${dayStart}), 0) AS day,
        COALESCE(SUM(("metadata"->'resendUsage'->>'units')::integer)
        FILTER (WHERE "metadata"->'resendUsage'->>'at' >= ${monthStart}), 0) AS month,
        COALESCE(BOOL_OR("event" = ${EMAIL_EVENTS.ACCOUNT_VERIFICATION} AND "recipient" = ${delivery.recipient}
          AND "metadata"->'resendUsage'->>'at' >= ${cooldownStart}), FALSE) AS "recentVerification"
      FROM "EmailDelivery"
      WHERE "provider" = 'RESEND' AND "metadata"->'resendUsage'->>'at' >= ${monthStart < cooldownStart ? monthStart : cooldownStart}
    `
    const reason = resendBudgetDecision({ ...usage, units, event: delivery.event })
    if (reason) return reason
    const reserved = await tx.emailDelivery.updateMany({
      where: { id: delivery.id, provider: 'RESEND', status: 'PENDING' },
      data: { metadata: { ...delivery.metadata, resendUsage: { at, units } } },
    })
    if (reserved.count !== 1) throw new Error('Email budget reservation lost its delivery claim.')
    return null
  }, { isolationLevel: 'ReadCommitted' })
}

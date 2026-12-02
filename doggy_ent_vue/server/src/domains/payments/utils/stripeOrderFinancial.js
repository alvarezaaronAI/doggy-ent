import { getPaymentConfig } from '../config/payment.config.js'

export const isStripePaymentIntentId = value => typeof value === 'string' && /^pi_[A-Za-z0-9]{1,128}$/.test(value)

export function stripeOrderSyncEnabled(env = process.env) {
  const config = getPaymentConfig(env)
  return env.STRIPE_ORDER_SYNC_ENABLED === 'true' && config.mode === 'sandbox' && config.issues.length === 0
}

export function mapStripeOrderFinancial(order) {
  const saved = order?.stripeFinancialSnapshot
  if (saved?.version !== 1 || saved.mode !== 'sandbox' || !/^acct_[A-Za-z0-9]{1,128}$/.test(saved.accountId || '')
    || !isStripePaymentIntentId(order.stripePaymentIntentId)) return null
  return {
    status: saved.status,
    amountCapturedCents: saved.amountCapturedCents,
    amountRefundedCents: saved.amountRefundedCents,
    amountPendingRefundCents: saved.amountPendingRefundCents,
    currency: saved.currency,
    checkedAt: saved.checkedAt,
    dashboardUrl: `https://dashboard.stripe.com/${saved.accountId}/test/payments/${order.stripePaymentIntentId}`,
  }
}

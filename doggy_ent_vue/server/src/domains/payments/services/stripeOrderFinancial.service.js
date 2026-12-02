import { getVerifiedStripeContext } from './paymentEnvironment.service.js'
import { findStripeFinancialOrder, saveStripeOrderFinancial } from '../repositories/stripeOrderFinancial.repository.js'
import { isStripePaymentIntentId, mapStripeOrderFinancial, stripeOrderSyncEnabled } from '../utils/stripeOrderFinancial.js'

const chargeID = value => typeof value === 'string' && /^ch_[A-Za-z0-9]{1,128}$/.test(value)
const refundID = value => typeof value === 'string' && /^re_[A-Za-z0-9]{1,128}$/.test(value)
const cents = value => Number.isSafeInteger(value) && value >= 0
const failure = (statusCode, message) => Object.assign(new Error(message), { statusCode, stripeOrderSyncError: true })
const mismatch = () => failure(409, 'Stripe payment details do not match this order. No payment status was changed.')

export async function readStripeOrderFinancial(order, { stripe, accountId, mode }, checkedAt) {
  if (mode !== 'sandbox' || !/^acct_[A-Za-z0-9]{1,128}$/.test(accountId || '')
    || !isStripePaymentIntentId(order.stripePaymentIntentId)) throw mismatch()
  const previous = order.stripeFinancialSnapshot
  if (previous && (previous.accountId !== accountId || previous.mode !== mode)) throw mismatch()
  const expected = Math.round(Number(order.total) * 100)
  const currency = String(order.currency || '').toLowerCase()
  if (!cents(expected) || expected === 0 || currency !== 'usd') throw mismatch()
  const intent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId, { expand: ['latest_charge'] })
  if (intent?.id !== order.stripePaymentIntentId || intent.livemode !== false || intent.amount !== expected || intent.currency !== currency) throw mismatch()

  const captured = intent.amount_received
  if (!cents(captured)) throw mismatch()
  const snapshot = { version: 1, mode, accountId, currency, checkedAt, amountCapturedCents: captured, amountRefundedCents: 0, amountPendingRefundCents: 0 }
  if (intent.status !== 'succeeded') {
    if (captured !== 0 || previous?.amountCapturedCents > 0) throw mismatch()
    return { ...snapshot, status: intent.status === 'canceled' ? 'CANCELED' : 'REVIEW' }
  }

  const charge = intent.latest_charge
  if (captured !== expected || !chargeID(charge?.id) || charge.payment_intent !== intent.id || charge.livemode !== false
    || charge.paid !== true || charge.captured !== true || charge.amount_captured !== captured || charge.currency !== currency) throw mismatch()

  const refunds = await stripe.refunds.list({ charge: charge.id, limit: 100 })
  if (refunds?.has_more !== false || !Array.isArray(refunds.data) || refunds.data.length > 100) {
    throw failure(503, 'Stripe refund history could not be fully checked. Review the payment in Stripe.')
  }
  const seen = new Set()
  let failed = false
  for (const refund of refunds.data) {
    if (!refundID(refund?.id) || seen.has(refund.id) || refund.charge !== charge.id || refund.payment_intent !== intent.id
      || refund.currency !== currency || !cents(refund.amount) || refund.amount === 0 || refund.amount > captured) throw mismatch()
    seen.add(refund.id)
    if (refund.status === 'succeeded') snapshot.amountRefundedCents += refund.amount
    else if (['pending', 'requires_action'].includes(refund.status)) snapshot.amountPendingRefundCents += refund.amount
    else if (refund.status === 'failed') failed = true
    else if (refund.status !== 'canceled') throw mismatch()
  }
  if (snapshot.amountRefundedCents + snapshot.amountPendingRefundCents > captured) throw mismatch()
  const status = snapshot.amountRefundedCents === captured ? 'REFUNDED'
    : snapshot.amountPendingRefundCents > 0 ? 'REFUND_PENDING'
      : charge.disputed === true || failed ? 'REVIEW'
        : snapshot.amountRefundedCents > 0 ? 'PARTIALLY_REFUNDED' : 'PAID'
  return { ...snapshot, status }
}

export function createStripeOrderFinancialSync({
  enabled = stripeOrderSyncEnabled, find = findStripeFinancialOrder, save = saveStripeOrderFinancial,
  context = getVerifiedStripeContext, now = () => new Date().toISOString(),
} = {}) {
  return async function syncStripeOrder({ orderId, paymentIntentId }) {
    if (!enabled()) throw failure(503, 'Stripe order sync is unavailable in this environment.')
    let stripeContext
    for (let attempt = 0; attempt < 3; attempt++) {
      const order = await find(orderId ? { orderId } : { paymentIntentId })
      if (!order) {
        if (orderId) throw failure(404, 'Order not found.')
        return null
      }
      if (!isStripePaymentIntentId(order.stripePaymentIntentId)) {
        throw failure(409, 'This order has no supported Stripe payment reference.')
      }
      stripeContext ||= await context()
      const snapshot = await readStripeOrderFinancial(order, stripeContext, now())
      if (await save(order, snapshot)) return mapStripeOrderFinancial({ ...order, stripeFinancialSnapshot: snapshot })
      // Even an unchanged observation advances the revision, so an older read must recheck Stripe.
    }
    throw failure(503, 'Stripe payment details are being updated. Check again shortly.')
  }
}

export const syncStripeOrder = createStripeOrderFinancialSync()

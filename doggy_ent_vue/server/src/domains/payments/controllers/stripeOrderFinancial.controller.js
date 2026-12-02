import Stripe from 'stripe'
import { getPaymentConfig } from '../config/payment.config.js'
import { syncStripeOrder } from '../services/stripeOrderFinancial.service.js'
import { isStripePaymentIntentId, stripeOrderSyncEnabled } from '../utils/stripeOrderFinancial.js'

const PAYMENT_EVENTS = new Set(['payment_intent.succeeded', 'payment_intent.canceled'])
const REFUND_EVENTS = new Set(['refund.created', 'refund.updated', 'refund.failed', 'charge.refunded'])
const DISPUTE_EVENTS = new Set(['charge.dispute.created', 'charge.dispute.updated', 'charge.dispute.closed'])
const unavailable = 'Stripe payment details could not be synced. Check Stripe or try again shortly.'

export function createStripeOrderWebhook({
  enabled = stripeOrderSyncEnabled, config = getPaymentConfig,
  readSecret = () => process.env.STRIPE_ORDER_WEBHOOK_SECRET,
  verify = (body, signature, secret) => Stripe.webhooks.constructEvent(body, signature, secret),
  sync = syncStripeOrder,
} = {}) {
  return async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const secret = readSecret()
    if (!enabled() || !secret) return res.status(503).json({ success: false, message: 'Stripe order sync is unavailable.' })
    let event
    try { event = verify(req.body, req.get('Stripe-Signature'), secret) }
    catch { return res.status(400).json({ success: false, message: 'Payment notification could not be verified.' }) }
    if (event?.livemode !== false || !/^evt_[A-Za-z0-9]{1,128}$/.test(event.id || '')
      || event.account && event.account !== config().expectedAccountId) {
      return res.status(400).json({ success: false, message: 'Payment notification could not be verified.' })
    }
    const object = event.data?.object
    const paymentIntentId = PAYMENT_EVENTS.has(event.type) ? object?.id
      : REFUND_EVENTS.has(event.type) || DISPUTE_EVENTS.has(event.type) ? object?.payment_intent : null
    // A refund of a legacy Stripe charge without a PaymentIntent has no matching store order.
    if (!isStripePaymentIntentId(paymentIntentId)) return res.json({ received: true })
    try {
      const result = await sync({ paymentIntentId })
      // A refund can arrive just before its order commits; ask Stripe to retry instead of discarding it.
      if (!result && (REFUND_EVENTS.has(event.type) || DISPUTE_EVENTS.has(event.type))) {
        return res.status(503).json({ success: false, message: 'A matching order is not available yet.' })
      }
      return res.json({ received: true })
    } catch {
      return res.status(503).json({ success: false, message: unavailable })
    }
  }
}

export function createAdminStripeOrderSync(sync = syncStripeOrder) {
  return async (req, res) => {
    res.set('Cache-Control', 'no-store')
    try {
      const result = await sync({ orderId: req.params.orderId })
      return res.json({ success: true, result })
    } catch (error) {
      const known = error.stripeOrderSyncError === true
      return res.status(known ? error.statusCode : 503).json({ success: false, message: known ? error.message : unavailable })
    }
  }
}

export const stripeOrderWebhook = createStripeOrderWebhook()
export const syncAdminStripeOrder = createAdminStripeOrderSync()

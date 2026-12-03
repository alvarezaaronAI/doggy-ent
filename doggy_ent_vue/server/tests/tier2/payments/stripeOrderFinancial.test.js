import { describe, it, expect, vi } from 'vitest'
import Stripe from 'stripe'
import { createStripeOrderFinancialSync, readStripeOrderFinancial } from '../../../src/domains/payments/services/stripeOrderFinancial.service.js'
import { createAdminStripeOrderSync, createStripeOrderWebhook } from '../../../src/domains/payments/controllers/stripeOrderFinancial.controller.js'
import { assertStripeFulfillmentChange } from '../../../src/domains/orders/repositories/orders.repository.js'
import { mapCustomerOrder, mapOrder } from '../../../src/domains/orders/mappers/orders.mapper.js'
import { stripeOrderSyncEnabled } from '../../../src/domains/payments/utils/stripeOrderFinancial.js'

const order = { id: 'order1', status: 'SHIPPED', total: 13.99, currency: 'usd', stripePaymentIntentId: 'pi_fixture', stripeFinancialRevision: 0 }
const checkedAt = '2026-12-02T00:00:00.000Z'
const charge = { id: 'ch_fixture', payment_intent: 'pi_fixture', livemode: false, currency: 'usd', captured: true, paid: true, amount_captured: 1399 }
const intent = { id: 'pi_fixture', livemode: false, currency: 'usd', status: 'succeeded', amount: 1399, amount_received: 1399, latest_charge: charge }
const refund = { id: 're_fixture', payment_intent: 'pi_fixture', charge: 'ch_fixture', currency: 'usd', status: 'succeeded', amount: 300 }
function stripeContext(refunds = [], pi = intent, hasMore = false) {
  return { mode: 'sandbox', accountId: 'acct_fixture', stripe: {
    paymentIntents: { retrieve: vi.fn().mockResolvedValue(pi) },
    refunds: { list: vi.fn().mockResolvedValue({ has_more: hasMore, data: refunds }) },
  } }
}
const full = { ...refund, amount: 1399 }
function response() {
  return { statusCode: 200, set: vi.fn(), status(code) { this.statusCode = code; return this }, json: vi.fn() }
}

describe('canonical Stripe order payment evidence', () => {
  it.each([
    [[], 'PAID', 0, 0],
    [[refund], 'PARTIALLY_REFUNDED', 300, 0],
    [[{ ...refund, status: 'pending' }], 'REFUND_PENDING', 0, 300],
    [[{ ...refund, status: 'failed' }], 'REVIEW', 0, 0],
    [[full], 'REFUNDED', 1399, 0],
  ])('classifies paid/refund evidence without mutating Stripe', async (rows, status, settled, pending) => {
    const p = stripeContext(rows)
    await expect(readStripeOrderFinancial(order, p, checkedAt)).resolves.toMatchObject({
      status, amountCapturedCents: 1399, amountRefundedCents: settled, amountPendingRefundCents: pending, checkedAt,
    })
    expect(p.stripe.refunds.list).toHaveBeenCalledWith({ charge: 'ch_fixture', limit: 100 })
  })

  it('shows a Stripe cancellation separately; does not treat it as a refund', async () => {
    await expect(readStripeOrderFinancial(order, stripeContext([], { ...intent, status: 'canceled', amount_received: 0, latest_charge: null }), checkedAt))
      .resolves.toMatchObject({ status: 'CANCELED', amountCapturedCents: 0, amountRefundedCents: 0 })
  })

  it('rejects foreign live, account, amount, charge and refund evidence and incomplete lists', async () => {
    const foreign = stripeContext()
    foreign.mode = 'live'
    const saved = { ...order, stripeFinancialSnapshot: { accountId: 'acct_previous', mode: 'sandbox' } }
    for (const p of [foreign, stripeContext([], { ...intent, livemode: true }), stripeContext([], { ...intent, amount: 500 }),
      stripeContext([], { ...intent, latest_charge: { ...charge, payment_intent: 'pi_wrong' } }),
      stripeContext([{ ...refund, currency: 'cad' }]), stripeContext([refund, refund])]) {
      await expect(readStripeOrderFinancial(order, p, checkedAt)).rejects.toMatchObject({ statusCode: 409 })
    }
    await expect(readStripeOrderFinancial(saved, stripeContext(), checkedAt)).rejects.toMatchObject({ statusCode: 409 })
    await expect(readStripeOrderFinancial(order, stripeContext([], intent, true), checkedAt)).rejects.toMatchObject({ statusCode: 503 })
  })

  it('rechecks Stripe after a concurrent financial update', async () => {
    const p = stripeContext([full])
    const find = vi.fn().mockResolvedValueOnce(order).mockResolvedValue({ ...order, stripeFinancialRevision: 1 })
    const save = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    const sync = createStripeOrderFinancialSync({ enabled: () => true, find, save, context: async () => p, now: () => checkedAt })
    const result = await sync({ paymentIntentId: order.stripePaymentIntentId })
    expect(result).toMatchObject({ status: 'REFUNDED', amountRefundedCents: 1399 })
    expect(p.stripe.paymentIntents.retrieve).toHaveBeenCalledTimes(2)
    expect(save.mock.calls[1][0].stripeFinancialRevision).toBe(1)
    const saved = save.mock.calls[1][1]
    find.mockResolvedValue({ ...order, stripeFinancialRevision: 2, stripeFinancialSnapshot: saved })
    save.mockResolvedValueOnce(true)
    expect(await sync({ paymentIntentId: order.stripePaymentIntentId })).toEqual(result)
    expect(save).toHaveBeenCalledTimes(3)
  })

  it('does not let an older pending refund overwrite a newer unchanged observation', async () => {
    const p = stripeContext()
    let finish, started
    const firstStarted = new Promise(resolve => { started = resolve })
    p.stripe.refunds.list.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; started() }))
    let stored = { ...order, stripeFinancialSnapshot: await readStripeOrderFinancial(order, stripeContext(), checkedAt) }
    const sync = createStripeOrderFinancialSync({ enabled: () => true, context: async () => p, now: () => checkedAt,
      find: async () => stored, save: async (old, snapshot) => {
        if (old.stripeFinancialRevision !== stored.stripeFinancialRevision) return false
        stored = { ...stored, stripeFinancialRevision: stored.stripeFinancialRevision+1, stripeFinancialSnapshot: snapshot }
        return true
      } })
    const earlier = sync({ paymentIntentId: order.stripePaymentIntentId })
    await firstStarted
    await expect(sync({ paymentIntentId: order.stripePaymentIntentId })).resolves.toMatchObject({ status: 'PAID' })
    finish({ has_more: false, data: [{ ...refund, status: 'pending' }] })
    await expect(earlier).resolves.toMatchObject({ status: 'PAID' })
    expect(stored.stripeFinancialRevision).toBe(2)
  })

  it('ignores unmatched intents without probing Stripe, and defaults off or fails closed in live mode', async () => {
    const context = vi.fn()
    const sync = createStripeOrderFinancialSync({ enabled: () => true, find: async () => null, context })
    expect(await sync({ paymentIntentId: 'pi_other' })).toBeNull()
    await expect(sync({ orderId: 'other' })).rejects.toMatchObject({ statusCode: 404 })
    expect(context).not.toHaveBeenCalled()
    expect(stripeOrderSyncEnabled({})).toBe(false)
    expect(stripeOrderSyncEnabled({ STRIPE_ORDER_SYNC_ENABLED: 'true', PAYMENT_MODE: 'live' })).toBe(false)
  })

  it('keeps verified refunds out of fulfillment and omits provider linkage from customer views', async () => {
    const saved = await readStripeOrderFinancial(order, stripeContext([full]), checkedAt)
    const persisted = { ...order, stripeFinancialSnapshot: saved }
    const admin = mapOrder(persisted)
    expect(admin).toMatchObject({ status: 'SHIPPED', stripeFinancial: { status: 'REFUNDED' } })
    expect(admin).not.toHaveProperty('stripeFinancialSnapshot')
    expect(admin).not.toHaveProperty('stripeFinancialRevision')
    const customer = mapCustomerOrder(persisted)
    expect(customer).toMatchObject({ status: 'SHIPPED', paymentStatus: 'REFUNDED' })
    expect(customer).not.toHaveProperty('stripeFinancial')
    expect(() => assertStripeFulfillmentChange(order, 'REFUNDED', true)).toThrow(/Issue refunds in Stripe/)
    expect(() => assertStripeFulfillmentChange(order, 'DELIVERED', true)).toThrow(/Sync the Stripe payment/)
    expect(() => assertStripeFulfillmentChange({ ...persisted, status: 'PAID' }, 'SHIPPED', false)).toThrow(/Resolve the Stripe payment/)
    expect(() => assertStripeFulfillmentChange(persisted, 'CANCELLED', true)).not.toThrow()
  })
})

describe('signed Stripe notification and staff-controller boundaries', () => {
  const secret = 'local-placeholder-webhook-signing-value'
  const event = { id: 'evt_fixture', type: 'refund.created', livemode: false, data: { object: { ...refund, amount: 999999 } } }
  function request(data, valid = true) {
    const payload = JSON.stringify(data)
    const header = Stripe.webhooks.generateTestHeaderString({ payload, secret: valid ? secret : 'different' })
    return { body: Buffer.from(payload), get: () => header }
  }
  it('validates exact bytes and account/mode; only sends the payment identifier to reconciliation', async () => {
    const sync = vi.fn().mockResolvedValue({})
    const handler = createStripeOrderWebhook({ enabled: () => true, config: () => ({ expectedAccountId: 'acct_fixture' }), readSecret: () => secret, sync })
    for (const req of [request(event, false), request({ ...event, livemode: true }), request({ ...event, account: 'acct_other' })]) {
      const res = response(); await handler(req, res); expect(res.statusCode).toBe(400)
    }
    const ignored = response()
    await handler(request({ ...event, type: 'invoice.created' }), ignored)
    expect(ignored.statusCode).toBe(200)
    expect(sync).not.toHaveBeenCalled()
    const accepted = response()
    await handler(request(event), accepted)
    expect(accepted.statusCode).toBe(200)
    expect(sync).toHaveBeenCalledExactlyOnceWith({ paymentIntentId: 'pi_fixture' })
  })

  it('asks Stripe to retry a refund that arrives before checkout commits', async () => {
    const sync = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ status: 'REFUNDED' }).mockResolvedValueOnce(null)
    const handler = createStripeOrderWebhook({ enabled: () => true, readSecret: () => secret, sync })
    const beforeCommit = response(); await handler(request(event), beforeCommit)
    expect(beforeCommit.statusCode).toBe(503)
    const afterCommit = response(); await handler(request(event), afterCommit)
    expect(afterCommit.statusCode).toBe(200)
    const canceled = response()
    await handler(request({ ...event, type: 'payment_intent.canceled', data: { object: { id: 'pi_abandoned' } } }), canceled)
    expect(canceled.statusCode).toBe(200)
  })

  it('reconciles from Stripe on a retry and keeps a redelivery from changing the result', async () => {
    const provider = stripeContext([refund])
    provider.stripe.refunds.list.mockRejectedValueOnce(new Error('temporary Stripe read failure'))
    let stored = { ...order }
    const sync = createStripeOrderFinancialSync({
      enabled: () => true, find: async () => stored, context: async () => provider, now: () => checkedAt,
      save: async (current, snapshot) => {
        expect(current.stripeFinancialRevision).toBe(stored.stripeFinancialRevision)
        stored = { ...stored, stripeFinancialSnapshot: snapshot, stripeFinancialRevision: current.stripeFinancialRevision + 1 }
        return true
      },
    })
    const handler = createStripeOrderWebhook({ enabled: () => true, readSecret: () => secret, sync })

    const first = response()
    await handler(request(event), first)
    expect(first.statusCode).toBe(503)
    expect(stored).toEqual(order)

    const retry = response()
    await handler(request(event), retry)
    expect(retry.statusCode).toBe(200)
    const firstFinancialView = mapOrder(stored).stripeFinancial
    expect(firstFinancialView).toMatchObject({ status: 'PARTIALLY_REFUNDED', amountRefundedCents: 300 })

    const redelivery = response()
    await handler(request(event), redelivery)
    expect(redelivery.statusCode).toBe(200)
    expect(mapOrder(stored)).toMatchObject({ status: 'SHIPPED', stripeFinancial: firstFinancialView })
    expect(provider.stripe.refunds.list).toHaveBeenCalledTimes(3)
  })

  it('fails closed with no secret, and transient failures get retry responses without provider internals', async () => {
    const sync = vi.fn().mockRejectedValue(new Error('provider private details'))
    const req = request(event)
    const off = response(); await createStripeOrderWebhook({ enabled: () => true, readSecret: () => undefined, sync })(req, off)
    expect(off.statusCode).toBe(503)
    expect(sync).not.toHaveBeenCalled()
    const retry = response(); await createStripeOrderWebhook({ enabled: () => true, readSecret: () => secret, sync })(req, retry)
    expect(retry.statusCode).toBe(503)
    expect(JSON.stringify(retry.json.mock.calls)).not.toContain('private')
    const admin = response(); await createAdminStripeOrderSync(sync)({ params: { orderId: 'order1' } }, admin)
    expect(admin.statusCode).toBe(503)
    expect(JSON.stringify(admin.json.mock.calls)).not.toContain('private')
  })
})

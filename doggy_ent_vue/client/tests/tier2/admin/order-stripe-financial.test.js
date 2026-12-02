import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { syncAdminOrderStripeFinancial } from '../../../src/domains/admin/api/adminPayments.api.js'
import AdminOrderCard from '../../../src/domains/admin/components/AdminOrderCard.vue'
import AdminOrderStatusPanel from '../../../src/domains/admin/components/AdminOrderStatusPanel.vue'
import AdminOrderStripePanel from '../../../src/domains/admin/components/AdminOrderStripePanel.vue'
import { useAdminOrderDetail } from '../../../src/domains/admin/composables/useAdminOrderDetail.js'
import { useAdminOrders } from '../../../src/domains/admin/composables/useAdminOrders.js'

const sandboxUrl = 'https://dashboard.stripe.com/acct_Fixture/test/payments/pi_Fixture'
const snapshot = {
  status: 'REFUND_PENDING',
  amountCapturedCents: 5000,
  amountRefundedCents: 1250,
  amountPendingRefundCents: 750,
  currency: 'usd',
  checkedAt: '2026-12-02T17:15:00Z',
  dashboardUrl: sandboxUrl,
}
const order = {
  id: 'order-1',
  status: 'PROCESSING',
  stripeFinancial: snapshot,
  stripeSyncAvailable: true,
  createdAt: '2026-12-02T17:00:00Z',
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json' },
})
const render = (component, props) => renderToString(createSSRApp(component, props))

async function renderCard(props) {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/admin/orders/:id', component: { render: () => null } },
  ] })
  await router.push('/admin/orders/order-1')
  return renderToString(createSSRApp(AdminOrderCard, {
    order: props, isFirstTimeCustomer: true,
  }).use(router))
}

afterEach(() => vi.unstubAllGlobals())

describe('Admin Stripe snapshot rendering', () => {
  it('shows captured, refunded and pending amounts, last verification and a sandbox link', async () => {
    const html = await render(AdminOrderStripePanel, { order })
    for (const text of ['Refund pending', 'Captured', '$50.00', '$12.50', '$7.50',
      'Last verified with Stripe', `datetime="${snapshot.checkedAt}"`,
      `href="${sandboxUrl}"`, 'View payment in Stripe sandbox', 'rel="noopener noreferrer"',
    ]) expect(html).toContain(text)
    expect(html).not.toMatch(/<button[^>]*disabled/)
    const dashboardUrl = 'https://dashboard.stripe.com/payments/pi_Fixture'
    const generic = await render(AdminOrderStripePanel, { order: { ...order, stripeFinancial: { ...snapshot, dashboardUrl } } })
    expect(generic).toContain(`href="${dashboardUrl}"`)
    expect(generic).not.toContain('Stripe sandbox')
  })

  it.each([
    'http://dashboard.stripe.com/test/payments/pi_Fixture',
    'https://dashboard.stripe.com.evil.invalid/test/payments/pi_Fixture',
    'https://staff@dashboard.stripe.com/test/payments/pi_Fixture',
    'https://dashboard.stripe.com:8443/test/payments/pi_Fixture',
    'https://dashboard.stripe.com/test/payments/pi_Fixture?redirect=elsewhere',
    'https://dashboard.stripe.com/test/payments/pi_Fixture#fragment',
    'https://dashboard.stripe.com/test/settings/pi_Fixture',
    'javascript:alert(1)',
  ])('keeps verified amounts but hides unsafe dashboard link %s', async dashboardUrl => {
    const html = await render(AdminOrderStripePanel, { order: { ...order, stripeFinancial: { ...snapshot, dashboardUrl } } })
    expect(html).not.toContain('href=')
    expect(html).toContain('Last verified with Stripe')
  })

  it('never treats an old order status as verification, and renders pending/error states', async () => {
    const legacy = { id: order.id, status: 'REFUNDED' }
    const unavailable = await render(AdminOrderStripePanel, { order: legacy })
    expect(unavailable).toContain('No Stripe verification on file.')
    expect(unavailable).toContain('Stripe sync is unavailable')
    expect(unavailable).toMatch(/<button[^>]*disabled/)
    expect(unavailable).not.toContain('Last verified')
    const pending = await render(AdminOrderStripePanel, { order, syncing: true })
    expect(pending).toMatch(/<button[^>]*disabled/)
    expect(pending).toContain('Syncing...')
    const failed = await render(AdminOrderStripePanel, { order, syncError: 'Stripe is temporarily unavailable.' })
    expect(failed).toMatch(/role="alert"[^>]*>Stripe is temporarily unavailable\./)
    expect(failed).toContain(`datetime="${snapshot.checkedAt}"`)
  })

  it('hides the manual refund option for either Stripe signal but retains the recorded status', async () => {
    const legacy = { id: order.id, status: 'REFUNDED' }
    const statusHtml = (value) => render(AdminOrderStatusPanel, { order: value, statusClass: () => '' })
    expect(await statusHtml(legacy)).toContain('value="REFUNDED"')
    for (const value of [{ ...legacy, stripeSyncAvailable: true },
      { ...legacy, stripeSyncAvailable: false, stripeFinancial: snapshot }]) {
      const html = await statusHtml(value)
      expect(html).not.toContain('value="REFUNDED"')
      expect(html).toContain('Recorded order status')
      expect(html).toContain('REFUNDED')
      expect(html).toContain('Cancelling fulfillment does not refund the payment.')
    }
  })

  it('flags a meaningful Stripe state without calling the order ready to fulfill', async () => {
    const flagged = await renderCard(order)
    expect(flagged).toContain('Stripe: Refund pending')
    expect(flagged).not.toContain('Ready to fulfill')
    expect(await renderCard({ ...order, stripeFinancial: { ...snapshot, status: 'PAID' } })).not.toContain('Stripe: Paid')
    const legacy = await renderCard({ ...order, status: 'REFUNDED', stripeFinancial: null })
    expect(legacy).toContain('Refund recorded on order')
    expect(legacy).not.toContain('Stripe:')
    const list = useAdminOrders()
    list.orders.value = [order, { ...order, id: 'legacy', status: 'REFUNDED', stripeFinancial: null },
      { ...order, id: 'unverified', stripeFinancial: null },
      { ...order, id: 'ready', stripeFinancial: null, stripeSyncAvailable: false }]
    expect(list.needsAttentionOrders.value.map(item => item.id)).toEqual(['order-1', 'legacy', 'unverified'])
    expect(list.readyToFulfillOrders.value.map(item => item.id)).toEqual(['ready'])
    list.paymentStatusFilter.value = 'REFUND_PENDING'
    expect(list.filteredOrders.value.map(item => item.id)).toEqual(['order-1'])
    list.paymentStatusFilter.value = 'unverified'
    expect(list.filteredOrders.value.map(item => item.id)).toEqual(['legacy', 'unverified'])
    list.clearOrderFilters()
    expect(list.filteredOrders.value.length).toBe(4)
  })
})

describe('Admin Stripe sync request', () => {
  it('makes one credentialed POST, updates only financial data and rejects manual refunds', async () => {
    const detail = useAdminOrderDetail(order.id)
    detail.order.value = { ...order, stripeFinancial: null, internalRecord: { id: 'fixture' } }
    const fetch = vi.fn().mockResolvedValue(json({ success: true, result: snapshot }))
    vi.stubGlobal('fetch', fetch)

    const first = detail.syncStripeFinancial()
    expect(detail.stripeSyncing.value).toBe(true)
    await detail.syncStripeFinancial()
    await first
    await detail.updateStatus({ status: 'REFUNDED' })

    expect(fetch).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/\/api\/admin\/payments\/orders\/order-1\/sync$/), {
      credentials: 'include', method: 'POST',
    })
    expect(detail.order.value).toEqual({ ...order, internalRecord: { id: 'fixture' } })
    expect(detail.stripeSyncing.value).toBe(false)
    expect(detail.stripeSyncMessage.value).toContain('synced')
  })

  it('retains the last snapshot on an app error and makes no request when unavailable', async () => {
    const detail = useAdminOrderDetail(order.id)
    detail.order.value = { ...order, stripeSyncAvailable: false }
    const fetch = vi.fn().mockResolvedValue(json({ message: 'Stripe sync is temporarily unavailable.' }, 503))
    vi.stubGlobal('fetch', fetch)
    await detail.syncStripeFinancial()
    expect(fetch).not.toHaveBeenCalled()
    detail.order.value.stripeSyncAvailable = true
    await detail.syncStripeFinancial()
    expect(detail.stripeSyncError.value).toBe('Stripe sync is temporarily unavailable.')
    expect(detail.stripeSyncing.value).toBe(false)
    expect(detail.order.value.stripeFinancial).toEqual(snapshot)
  })

  it('does not let an overlapping detail refresh replace a newer sync', async () => {
    const detail = useAdminOrderDetail(order.id)
    detail.order.value = { ...order, stripeFinancial: null }
    let respondToRead
    const read = new Promise(resolve => { respondToRead = resolve })
    vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(read)
      .mockResolvedValueOnce(json({ success: true, result: snapshot })))
    const refresh = detail.refreshEmailActivity('Email activity updated.')
    await detail.syncStripeFinancial()
    respondToRead(json({ ...order, status: 'SHIPPED', stripeFinancial: null }))
    await refresh
    expect(detail.order.value.status).toBe('SHIPPED')
    expect(detail.order.value.stripeFinancial).toEqual(snapshot)
  })

  it('rejects malformed and non-JSON success responses', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(json({ success: true, result: { ...snapshot, amountRefundedCents: '1250' } }))
      .mockResolvedValueOnce(new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } })))
    await expect(syncAdminOrderStripeFinancial(order.id)).rejects.toThrow('Unable to sync payment from Stripe.')
    await expect(syncAdminOrderStripeFinancial(order.id)).rejects.toThrow('non-JSON response')
  })
})

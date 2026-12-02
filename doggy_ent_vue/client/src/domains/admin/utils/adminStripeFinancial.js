import { ORDER_STATUSES } from '../constants/adminOrders.constants'
import { normalizeStripeDashboardPaymentsUrl } from './stripeDashboard.js'

const stripeStatuses = new Map([
  ['PAID', { label: 'Paid', className: 'bg-green-100 text-green-700' }],
  ['PARTIALLY_REFUNDED', { label: 'Partially refunded', className: 'bg-amber-100 text-amber-800' }],
  ['REFUNDED', { label: 'Refunded', className: 'bg-stone-200 text-stone-700' }],
  ['REFUND_PENDING', { label: 'Refund pending', className: 'bg-amber-100 text-amber-800' }],
  ['CANCELED', { label: 'Payment canceled', className: 'bg-red-100 text-red-700' }],
  ['REVIEW', { label: 'Needs review', className: 'bg-amber-100 text-amber-800' }],
])

export function readStripeFinancial(value) {
  if (!stripeStatuses.has(value?.status)) return null
  const {
    status, amountCapturedCents, amountRefundedCents, amountPendingRefundCents,
    currency, checkedAt, dashboardUrl,
  } = value
  if (
    ![amountCapturedCents, amountRefundedCents, amountPendingRefundCents]
      .every(amount => Number.isSafeInteger(amount) && amount >= 0) ||
    amountRefundedCents + amountPendingRefundCents > amountCapturedCents ||
    typeof currency !== 'string' || !/^[a-z]{3}$/i.test(currency) ||
    typeof checkedAt !== 'string' || !Number.isFinite(Date.parse(checkedAt))
  ) return null

  return { status, amountCapturedCents, amountRefundedCents, amountPendingRefundCents, currency, checkedAt,
    dashboardUrl: readDashboardLink(dashboardUrl)?.href ?? null }
}

export function readDashboardLink(value) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    const paymentPath = url.pathname.match(/^(.*\/payments)\/(pi_[a-z0-9]+|ch_[a-z0-9]+)\/?$/i)
    if (!paymentPath || url.search || url.hash) return null
    url.pathname = paymentPath[1]
    const base = normalizeStripeDashboardPaymentsUrl(url.href)
    return base ? {
      href: `${base}/${paymentPath[2]}`,
      sandbox: url.pathname.endsWith('/test/payments'),
    } : null
  } catch {
    return null
  }
}

export function getStripeFinancialStatus(status) {
  return stripeStatuses.get(status)
}

export const stripeFinancialFilterOptions = [...stripeStatuses].map(([value, { label }]) => ({ value, label }))

export function needsStripeFinancialAttention(order) {
  const snapshot = readStripeFinancial(order.stripeFinancial)
  return snapshot ? snapshot.status !== 'PAID' : order.stripeSyncAvailable === true
}

export function getOrderStripeBadge(order) {
  const snapshot = readStripeFinancial(order.stripeFinancial)
  if (!snapshot) return null
  if (snapshot.status === 'PAID' && [
    ORDER_STATUSES.PAID, ORDER_STATUSES.PROCESSING, ORDER_STATUSES.SHIPPED, ORDER_STATUSES.DELIVERED,
  ].includes(order.status)) return null
  return getStripeFinancialStatus(snapshot.status)
}

export function canManuallySetRefunded(order) {
  return order.stripeSyncAvailable !== true && order.stripeFinancial == null
}

export function formatStripeFinancialAmount(cents, currency) {
  return (cents / 100).toLocaleString(undefined, { style: 'currency', currency })
}

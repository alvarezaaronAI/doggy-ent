import { computed, ref } from 'vue'
import {
  fetchAdminOrderById,
  refreshAdminOrderTracking,
  updateAdminOrderTracking,
  updateAdminOrderStatus,
} from '../api/adminOrders.api'
import { syncAdminOrderStripeFinancial } from '../api/adminPayments.api'
import { ORDER_STATUSES } from '../constants/adminOrders.constants'
import { canManuallySetRefunded } from '../utils/adminStripeFinancial'

export function useAdminOrderDetail(orderId) {
  const order = ref(null)
  const loading = ref(false)
  const trackingSaving = ref(false)
  const statusSaving = ref(false)
  const stripeSyncing = ref(false)
  const stripeSyncError = ref('')
  const stripeSyncMessage = ref('')
  const error = ref('')
  const statusMessage = ref('')
  let stripeSyncRevision = 0

  async function readOrder() {
    const revision = stripeSyncRevision
    const loadedOrder = await fetchAdminOrderById(orderId)
    // An overlapping fulfillment or email refresh can return a pre-sync snapshot.
    if (revision !== stripeSyncRevision && loadedOrder && order.value?.id === loadedOrder.id &&
      !(Date.parse(loadedOrder.stripeFinancial?.checkedAt) >= Date.parse(order.value.stripeFinancial?.checkedAt))) {
      order.value = { ...loadedOrder, stripeFinancial: order.value.stripeFinancial }
    } else {
      order.value = loadedOrder
    }
  }

  async function applyOrderUpdate(savedOrder, message) {
    const { stripeFinancial, stripeSyncAvailable } = order.value
    order.value = { ...savedOrder, stripeFinancial, stripeSyncAvailable, internalRecord: null }
    try {
      await readOrder()
      statusMessage.value = message
    } catch {
      statusMessage.value = `${message} Internal details could not be refreshed; reload this page to retry.`
    }
  }

  const orderReference = computed(
    () =>
      order.value?.customerReference || order.value?.orderNumber || 'Pending',
  )

  const shippingAddress = computed(() => {
    if (!order.value) return 'N/A'

    return (
      [
        order.value.address1,
        order.value.address2,
        [order.value.city, order.value.state, order.value.zip]
          .filter(Boolean)
          .join(', '),
        order.value.country,
      ]
        .filter(Boolean)
        .join(' · ') || 'N/A'
    )
  })

  const campaignAttributions = computed(() =>
    Array.isArray(order.value?.campaignAttributions)
      ? order.value.campaignAttributions
      : [],
  )

  const sameCustomerOrders = computed(() =>
    Array.isArray(order.value?.sameCustomerOrders)
      ? order.value.sameCustomerOrders
      : [],
  )

  function formatPrice(value) {
    return Number(value || 0).toLocaleString(undefined, {
      style: 'currency',
      currency: 'USD',
    })
  }

  function formatDate(value) {
    if (!value) return 'N/A'
    return new Date(value).toLocaleString()
  }

  function statusClass(status) {
    if (status === ORDER_STATUSES.PENDING) return 'bg-amber-100 text-amber-700'
    if (status === ORDER_STATUSES.PAID) return 'bg-green-100 text-green-700'
    if (status === ORDER_STATUSES.PROCESSING)
      return 'bg-purple-100 text-purple-700'
    if (status === ORDER_STATUSES.SHIPPED)
      return 'bg-indigo-100 text-indigo-700'
    if (status === ORDER_STATUSES.DELIVERED) return 'bg-blue-100 text-blue-700'
    if (status === ORDER_STATUSES.CANCELLED) return 'bg-red-100 text-red-700'
    if (status === ORDER_STATUSES.REFUNDED) return 'bg-stone-200 text-stone-700'
    return 'bg-stone-200 text-stone-700'
  }

  async function updateStatus({ status, note }) {
    if (!order.value?.id || statusSaving.value) return
    if (status === ORDER_STATUSES.REFUNDED && !canManuallySetRefunded(order.value)) return

    statusSaving.value = true
    statusMessage.value = 'Updating order...'

    try {
      const savedOrder = await updateAdminOrderStatus(order.value.id, {
        status,
        note,
      })
      await applyOrderUpdate(savedOrder, 'Order updated.')
    } catch (error) {
      statusMessage.value = error.message || 'Unable to update order.'
    } finally {
      statusSaving.value = false
    }
  }

  async function updateTracking(payload) {
    if (!order.value?.id) return

    trackingSaving.value = true
    statusMessage.value = 'Saving tracking...'

    try {
      const result = await updateAdminOrderTracking(order.value.id, payload)

      await applyOrderUpdate(result.order || result, 'Tracking saved.')
    } catch (error) {
      statusMessage.value = error.message || 'Unable to save tracking.'
    } finally {
      trackingSaving.value = false
    }
  }

  async function refreshTracking() {
    if (!order.value?.id) return

    trackingSaving.value = true
    statusMessage.value = 'Refreshing tracking...'

    try {
      const result = await refreshAdminOrderTracking(order.value.id)

      await applyOrderUpdate(result.order || result, 'Tracking refreshed.')
    } catch (error) {
      statusMessage.value = error.message || 'Unable to refresh tracking.'
    } finally {
      trackingSaving.value = false
    }
  }

  async function loadOrder() {
    loading.value = true
    error.value = ''
    statusMessage.value = ''
    stripeSyncError.value = ''
    stripeSyncMessage.value = ''

    try {
      await readOrder()
    } catch (loadError) {
      error.value = loadError.message || 'Unable to load order.'
      order.value = null
    } finally {
      loading.value = false
    }
  }

  async function refreshEmailActivity(message) {
    statusMessage.value = message
    try { await readOrder() }
    catch { statusMessage.value = message + ' Email activity could not be refreshed; reload to check it.' }
  }

  async function syncStripeFinancial() {
    const id = order.value?.id
    if (!id || order.value.stripeSyncAvailable !== true || stripeSyncing.value) return

    stripeSyncing.value = true
    stripeSyncError.value = ''
    stripeSyncMessage.value = ''
    try {
      const snapshot = await syncAdminOrderStripeFinancial(id)
      if (order.value?.id === id) {
        if (!(Date.parse(order.value.stripeFinancial?.checkedAt) > Date.parse(snapshot.checkedAt))) {
          order.value = { ...order.value, stripeFinancial: snapshot }
          stripeSyncRevision++
        }
        stripeSyncMessage.value = 'Stripe payment details synced.'
      }
    } catch (syncError) {
      if (order.value?.id === id) {
        stripeSyncError.value = syncError.message || 'Unable to sync payment from Stripe.'
      }
    } finally {
      stripeSyncing.value = false
    }
  }

  return {
    order,
    loading,
    trackingSaving,
    statusSaving,
    stripeSyncing,
    stripeSyncError,
    stripeSyncMessage,
    statusMessage,
    error,
    orderReference,
    shippingAddress,
    campaignAttributions,
    sameCustomerOrders,
    formatPrice,
    formatDate,
    statusClass,
    updateStatus,
    updateTracking,
    refreshTracking,
    loadOrder,
    refreshEmailActivity,
    syncStripeFinancial,
  }
}

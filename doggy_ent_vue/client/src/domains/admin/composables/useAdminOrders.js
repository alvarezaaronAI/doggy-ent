import { computed, ref } from 'vue'
import { fetchAdminOrderStats, fetchAdminOrders } from '../api/adminOrders.api'
import {
  DEFAULT_ORDER_STATS,
  ORDER_FILTER_ALL,
  ORDER_GROUP_CONFIG,
  ORDER_STATUSES,
} from '../constants/adminOrders.constants'
import { needsStripeFinancialAttention, readStripeFinancial } from '../utils/adminStripeFinancial'

const activeFulfillmentStatuses = [ORDER_STATUSES.PAID, ORDER_STATUSES.PROCESSING, ORDER_STATUSES.SHIPPED]

export function useAdminOrders() {
  const orders = ref([])
  const loading = ref(false)
  const error = ref('')
  const statsError = ref('')
  const orderSearchQuery = ref('')
  const orderStatusFilter = ref(ORDER_FILTER_ALL)
  const paymentStatusFilter = ref(ORDER_FILTER_ALL)
  const stats = ref({ ...DEFAULT_ORDER_STATS })

  const filteredOrders = computed(() => {
    const query = orderSearchQuery.value.trim().toLowerCase()

    return orders.value.filter((order) => {
      const matchesQuery =
        !query ||
        [
          order.id,
          order.orderNumber,
          order.customerReference,
          order.stripePaymentIntentId,
          order.customerName,
          order.customerEmail,
          order.customerPhone,
          order.city,
          order.status,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query))

      const matchesStatus =
        orderStatusFilter.value === ORDER_FILTER_ALL ||
        order.status === orderStatusFilter.value

      const payment = readStripeFinancial(order.stripeFinancial)
      const matchesPayment = paymentStatusFilter.value === ORDER_FILTER_ALL
        || (paymentStatusFilter.value === 'unverified'
          ? order.stripeSyncAvailable === true && !payment
          : payment?.status === paymentStatusFilter.value)
      return matchesQuery && matchesStatus && matchesPayment
    })
  })

  const cancelledOrders = computed(() =>
    filteredOrders.value.filter(
      (order) => order.status === ORDER_STATUSES.CANCELLED,
    ),
  )

  const fulfilledOrders = computed(() =>
    filteredOrders.value.filter(
      (order) => order.status === ORDER_STATUSES.DELIVERED,
    ),
  )

  const readyToFulfillOrders = computed(() =>
    filteredOrders.value.filter((order) =>
      activeFulfillmentStatuses.includes(order.status) && !needsStripeFinancialAttention(order),
    ),
  )

  const needsAttentionOrders = computed(() =>
    filteredOrders.value.filter((order) =>
      order.status === ORDER_STATUSES.PENDING ||
      order.status === ORDER_STATUSES.REFUNDED ||
      (activeFulfillmentStatuses.includes(order.status) && needsStripeFinancialAttention(order)),
    ),
  )

  const orderBuckets = computed(() => ({
    'needs-attention': needsAttentionOrders.value,
    'ready-to-fulfill': readyToFulfillOrders.value,
    fulfilled: fulfilledOrders.value,
    cancelled: cancelledOrders.value,
  }))

  const orderGroups = computed(() =>
    ORDER_GROUP_CONFIG.map((group) => {
      const groupOrders = orderBuckets.value[group.key] || []

      return {
        ...group,
        countLabel: `${groupOrders.length} ${group.countSuffix}`,
        orders: groupOrders,
      }
    }),
  )

  function clearOrderFilters() {
    orderSearchQuery.value = ''
    orderStatusFilter.value = ORDER_FILTER_ALL
    paymentStatusFilter.value = ORDER_FILTER_ALL
  }

  async function loadOrders() {
    loading.value = true
    error.value = ''

    try {
      orders.value = await fetchAdminOrders()
    } catch (loadError) {
      error.value = loadError.message || 'Unable to load orders.'
    } finally {
      loading.value = false
    }
  }

  async function loadStats() {
    statsError.value = ''
    try {
      stats.value = {
        ...stats.value,
        ...(await fetchAdminOrderStats()),
      }
    } catch (loadError) {
      statsError.value = loadError.message || 'Unable to load order totals.'
    }
  }

  async function loadPageData() {
    await Promise.all([loadOrders(), loadStats()])
  }

  function isFirstTimeCustomer(order) {
    const email = String(order.customerEmail || '')
      .trim()
      .toLowerCase()

    if (!email) return true

    const matchingOrders = orders.value.filter((candidate) => {
      const candidateEmail = String(candidate.customerEmail || '')
        .trim()
        .toLowerCase()

      return email && candidateEmail === email
    })

    return matchingOrders.length <= 1
  }

  return {
    error,
    statsError,
    cancelledOrders,
    clearOrderFilters,
    filteredOrders,
    fulfilledOrders,
    isFirstTimeCustomer,
    loadOrders,
    loadPageData,
    loadStats,
    loading,
    needsAttentionOrders,
    orderGroups,
    paymentStatusFilter,
    orderSearchQuery,
    orderStatusFilter,
    orders,
    readyToFulfillOrders,
    stats,
  }
}

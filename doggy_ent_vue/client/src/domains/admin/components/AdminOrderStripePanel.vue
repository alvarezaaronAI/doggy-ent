<script setup>
import { computed } from 'vue'
import AdminIcon from './AdminIcon.vue'
import { formatAdminOrderDate } from '../utils/adminOrders.utils'
import {
  formatStripeFinancialAmount,
  getStripeFinancialStatus,
  readDashboardLink,
  readStripeFinancial,
} from '../utils/adminStripeFinancial'

const props = defineProps({
  order: { type: Object, required: true },
  syncing: Boolean,
  syncError: { type: String, default: '' },
  syncMessage: { type: String, default: '' },
})
defineEmits(['sync'])

const financial = computed(() => readStripeFinancial(props.order.stripeFinancial))
const status = computed(() => getStripeFinancialStatus(financial.value?.status))
const dashboard = computed(() => readDashboardLink(financial.value?.dashboardUrl))
const amounts = computed(() => financial.value ? [
  { label: 'Captured', cents: financial.value.amountCapturedCents },
  { label: 'Refunded', cents: financial.value.amountRefundedCents },
  { label: 'Remaining after refunds', cents: financial.value.amountCapturedCents - financial.value.amountRefundedCents },
  { label: 'Pending refund', cents: financial.value.amountPendingRefundCents },
] : [])
</script>

<template>
  <section class="admin-form-section" aria-labelledby="stripe-financial-heading">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="stripe-financial-heading">Stripe payment</h2>
        <span v-if="status" class="admin-badge mt-2" :class="status.className">{{ status.label }}</span>
        <p v-else class="admin-muted mt-2">No Stripe verification on file.</p>
      </div>
      <button
        type="button"
        class="admin-button"
        :disabled="syncing || order.stripeSyncAvailable !== true"
        @click="$emit('sync')"
      >
        <AdminIcon name="refresh" /> {{ syncing ? 'Syncing...' : 'Sync from Stripe' }}
      </button>
    </div>
    <template v-if="financial">
      <dl class="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <div v-for="{ label, cents } in amounts" :key="label">
          <dt class="admin-muted">{{ label }}</dt>
          <dd class="font-semibold">{{ formatStripeFinancialAmount(cents, financial.currency) }}</dd>
        </div>
      </dl>
      <p class="admin-muted mt-3">
        {{ financial.currency.toUpperCase() }} &middot; Last verified with Stripe
        <time :datetime="financial.checkedAt">{{ formatAdminOrderDate(financial.checkedAt) }}</time>
      </p>
      <a
        v-if="dashboard"
        class="admin-link mt-2"
        :href="dashboard.href"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ dashboard.sandbox ? 'View payment in Stripe sandbox' : 'View payment in Stripe' }}
        <AdminIcon name="external" />
      </a>
    </template>
    <p v-if="order.stripeSyncAvailable !== true" class="admin-muted mt-3">Stripe sync is unavailable for this order.</p>
    <p v-if="syncError" class="admin-alert admin-error mt-3" role="alert">{{ syncError }}</p>
    <p v-if="syncing || syncMessage" class="admin-muted mt-3" role="status">
      {{ syncing ? 'Checking Stripe for the latest payment status...' : syncMessage }}
    </p>
  </section>
</template>

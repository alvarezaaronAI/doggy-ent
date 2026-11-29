<script setup>
import { onMounted, ref } from 'vue'
import AdminIcon from './AdminIcon.vue'
import { fetchAdminCustomerSessions, revokeAdminCustomerSessions } from '../api/adminCustomers.api.js'
import { formatAdminOrderDate } from '../utils/adminOrders.utils'

const props = defineProps({ customerId: { type: String, required: true } })
const sessions = ref(null)
const pending = ref('')
const error = ref('')
const message = ref('')

async function loadSessions(fallback) {
  sessions.value = null
  try {
    sessions.value = await fetchAdminCustomerSessions(props.customerId)
  } catch {
    error.value = fallback
  }
}

async function refresh() {
  if (pending.value) return
  pending.value = 'refresh'
  message.value = ''
  error.value = ''
  try {
    await loadSessions('Unable to load active sessions. Try refreshing.')
  } finally {
    pending.value = ''
  }
}

async function revokeAll() {
  if (pending.value || !sessions.value?.length) return
  if (!window.confirm('Sign this customer out of all sessions? They can sign in again if their account is active.')) return
  pending.value = 'revoke'
  message.value = ''
  error.value = ''
  try {
    const { revokedCount } = await revokeAdminCustomerSessions(props.customerId)
    message.value = revokedCount
      ? 'Customer signed out of all sessions.'
      : 'No sessions remained to sign out.'
    pending.value = 'refresh'
    await loadSessions('Unable to refresh active sessions after sign-out.')
  } catch {
    error.value = 'Unable to confirm sign-out. Refresh sessions before trying again.'
    sessions.value = null
  } finally {
    pending.value = ''
  }
}

onMounted(refresh)
</script>

<template>
  <section class="admin-form-section mt-6" aria-labelledby="customer-sessions-title">
    <h3 id="customer-sessions-title">Active sessions</h3>
    <p v-if="message" class="admin-alert admin-success mt-3" role="status">{{ message }}</p>
    <p v-if="error" class="admin-alert admin-error mt-3" role="alert">{{ error }}</p>
    <p v-if="pending === 'refresh'" class="admin-muted mt-3" role="status">Loading sessions...</p>
    <p v-else-if="pending === 'revoke'" class="admin-muted mt-3" role="status">Signing out sessions...</p>
    <p v-if="sessions && !sessions.length" class="admin-muted mt-3" role="status">No active sessions.</p>
    <ul v-else-if="sessions" class="mt-3 space-y-3 text-sm">
      <li v-for="(session, index) in sessions" :key="index">
        <p class="font-medium">{{ session.browser || 'Unknown browser' }}</p>
        <p class="admin-muted">
          Signed in <time :datetime="session.createdAt">{{ formatAdminOrderDate(session.createdAt) }}</time>
        </p>
        <p class="admin-muted">
          Expires <time :datetime="session.expiresAt">{{ formatAdminOrderDate(session.expiresAt) }}</time>
        </p>
      </li>
    </ul>
    <div class="mt-4 flex flex-wrap gap-2">
      <button class="admin-button aria-disabled:opacity-50" type="button" :aria-disabled="!!pending" @click="refresh">
        <AdminIcon name="refresh" /> Refresh sessions
      </button>
      <button
        class="admin-button aria-disabled:opacity-50"
        type="button"
        :aria-disabled="!!pending || !sessions?.length"
        @click="revokeAll"
      >
        <AdminIcon name="logout" /> Sign out all sessions
      </button>
    </div>
  </section>
</template>

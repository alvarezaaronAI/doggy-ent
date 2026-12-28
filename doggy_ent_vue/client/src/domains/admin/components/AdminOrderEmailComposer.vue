<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { Mail, Send } from '@lucide/vue'
import { fetchEmailTemplates, previewEmailTemplate, sendOrderEmail } from '../api/adminEmailTemplates.api.js'
import { MANUAL_RECEIPT_PREVIEW_MS, manualReceiptHref } from '../utils/manualReceiptDraft.js'
import AdminEmailPreview from './AdminEmailPreview.vue'
import AdminManualReceiptDraft from './AdminManualReceiptDraft.vue'
const props = defineProps({ order: { type: Object, required: true } })
const emit = defineEmits(['sent'])
const templates = ref([]), selected = ref(''), preview = ref(null), error = ref(''), message = ref(''), busy = ref(false), live = ref(false), confirmed = ref(false)
let generation = 0
const choices = computed(() => templates.value.filter(item => !item.archived))
const previewExpiresAt = ref(0)
const draftHref = computed(() => manualReceiptHref(preview.value, selected.value))
const automaticReceiptNote = computed(() => {
  const receipt = props.order.emailDeliveries?.find(item => item.event === 'ORDER_CONFIRMATION' && item.automatic === true)
  if (!receipt) return ''
  return ({
    QUEUED: 'An automatic payment confirmation is queued. Review email activity before sending another payment confirmation.',
    PENDING: 'An automatic payment confirmation is being handled. Check provider activity before sending another payment confirmation.',
    SENT: 'The provider accepted an automatic payment confirmation. This is not proof of inbox delivery.',
    FAILED: 'An automatic payment confirmation needs review. Check provider activity before retrying or sending another confirmation.',
    MOCKED: 'An automatic payment confirmation was recorded as a test. No email was sent.',
  })[receipt.status] || 'Automatic payment confirmation activity is recorded. Review email activity before sending another confirmation.'
})
function invalidate() { generation++; preview.value = null; previewExpiresAt.value = 0; confirmed.value = false; live.value = false }
watch([selected, () => props.order.id, () => props.order.updatedAt], invalidate, { flush: 'sync' })
onMounted(async () => {
  try {
    const data = await fetchEmailTemplates(); templates.value = data.templates
    const event = ({ PROCESSING: 'ORDER_STATUS_UPDATE', SHIPPED: 'ORDER_SHIPPED', DELIVERED: 'ORDER_DELIVERED', CANCELLED: 'ORDER_CANCELLED' })[props.order.status] || 'ORDER_CONFIRMATION'
    selected.value = choices.value.find(item => item.event === event)?.id || ''
  } catch (e) { error.value = e.message }
})
async function prepare() {
  invalidate(); const requestId = generation; busy.value = true; error.value = ''; message.value = ''
  const expiresAt = Date.now() + MANUAL_RECEIPT_PREVIEW_MS
  try {
    const result = await previewEmailTemplate(selected.value, { orderId: props.order.id })
    if (requestId === generation) {
      previewExpiresAt.value = expiresAt
      preview.value = result
    }
  }
  catch (e) { error.value = e.message } finally { busy.value = false }
}
async function send() {
  if (!preview.value?.previewProof || !confirmed.value || busy.value) return
  busy.value = true; error.value = ''; message.value = ''
  try {
    const result = await sendOrderEmail(selected.value, { previewProof: preview.value.previewProof, dryRun: !live.value, confirmed: true })
    message.value = result.message; invalidate(); emit('sent', result.message)
  } catch (e) { error.value = e.message; invalidate() } finally { busy.value = false }
}
</script>
<template>
  <section class="admin-form-section">
    <div class="admin-row"><h2>Customer email</h2><RouterLink class="admin-link" to="/admin/email-templates">Edit templates</RouterLink></div>
    <p class="admin-muted mt-2 text-sm">Payment confirmations can send automatically when enabled. Preparation, shipping and other order updates require your preview and send.</p>
    <p v-if="automaticReceiptNote" class="admin-alert mt-4 text-sm" role="status">{{ automaticReceiptNote }}</p>
    <p v-if="error" role="alert" class="admin-alert admin-alert-error mt-4">{{ error }}</p><p v-if="message" role="status" class="admin-alert mt-4">{{ message }}</p>
    <fieldset :disabled="busy" class="mt-4 space-y-4">
      <label class="admin-field">Customer email template<select v-model="selected"><option value="" disabled>Choose template</option><option v-for="template in choices" :key="template.id" :value="template.id">{{ template.name }}{{ template.suggested ? ' · Suggested' : '' }}</option></select></label>
      <button class="admin-button" type="button" :disabled="!selected || busy" @click="prepare"><Mail :size="16" />{{ busy ? 'Working...' : 'Preview customer email' }}</button>
      <template v-if="preview">
        <AdminEmailPreview :preview="preview" />
        <label v-if="preview.provider.live" class="flex items-start gap-3 text-sm"><input v-model="live" type="checkbox" class="mt-1" />Send a real email to the recipient above. Unchecked records a dry run only.</label>
        <p v-else class="admin-muted text-sm">Live email is disabled. This action records a dry run only.</p>
        <label class="flex items-start gap-3 text-sm"><input v-model="confirmed" type="checkbox" class="mt-1" />I reviewed the recipient, order details and message.</label>
        <button class="admin-button admin-primary" type="button" :disabled="!confirmed || busy" @click="send"><Send :size="16" />{{ live ? 'Send customer email' : 'Record dry run' }}</button>
        <AdminManualReceiptDraft v-if="confirmed && draftHref && !live" :href="draftHref" :text="preview.text" :expires-at="previewExpiresAt" />
      </template>
    </fieldset>
  </section>
</template>

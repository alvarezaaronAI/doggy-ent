<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { Copy, Mail } from '@lucide/vue'

const props = defineProps({
  href: { type: String, required: true },
  text: { type: String, required: true },
  expiresAt: { type: Number, required: true },
})
const copyState = ref('ready')
const expired = ref(false)
let timer

function stillCurrent(event) {
  if (Date.now() < props.expiresAt) return true
  expired.value = true
  event?.preventDefault()
  return false
}

onMounted(() => {
  if (stillCurrent()) timer = setTimeout(() => { expired.value = true }, props.expiresAt - Date.now())
})
onUnmounted(() => clearTimeout(timer))

async function copyReceipt() {
  if (copyState.value === 'copying' || !stillCurrent()) return
  copyState.value = 'copying'
  try {
    await navigator.clipboard.writeText(props.text)
    copyState.value = 'copied'
  } catch {
    copyState.value = 'blocked'
  }
}
</script>

<template>
  <details class="space-y-3 border-t border-[var(--admin-line)] pt-3">
    <summary class="admin-link cursor-pointer">Use your mail app</summary>
    <p class="admin-muted text-sm">Check receipt activity before sending. Drafts opened here are not sent or logged by the shop.</p>
    <p v-if="expired" class="admin-muted text-sm" role="status">This preview expired. Preview the receipt again.</p>
    <div v-else class="flex flex-wrap gap-2">
      <a class="admin-button" :href="href" @click="stillCurrent"><Mail :size="16" aria-hidden="true" />Open mail draft</a>
      <button class="admin-button" type="button" :disabled="copyState === 'copying'" @click="copyReceipt">
        <Copy :size="16" aria-hidden="true" />{{ copyState === 'copying' ? 'Copying...' : 'Copy receipt text' }}
      </button>
    </div>
    <p v-if="!expired && copyState === 'copied'" class="admin-muted text-sm" role="status">Receipt text copied. No email was sent.</p>
    <template v-if="!expired && copyState === 'blocked'">
      <p class="admin-muted text-sm" role="status">Clipboard access was blocked. The receipt text is available below.</p>
      <label class="admin-field">Receipt text<textarea :value="text" readonly rows="6" /></label>
    </template>
  </details>
</template>

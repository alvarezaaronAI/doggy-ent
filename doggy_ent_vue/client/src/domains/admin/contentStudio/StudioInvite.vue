<script setup>
import { computed, ref } from 'vue'
import { Copy, UserPlus, X } from '@lucide/vue'
const props = defineProps({ api: Object, expires: String })
const emit = defineEmits(['expiry'])
const dialog = ref()
const issued = ref('')
const info = ref('')
const error = ref('')
const busy = ref(false)
const url = new URL('/content-studio', window.location.origin).href
const active = computed(() => Date.parse(props.expires) > Date.now())

async function change(revoke) {
  if (active.value && !window.confirm('The current code will stop working immediately. Continue?')) return
  busy.value = true
  info.value = error.value = issued.value = ''
  try {
    if (revoke) {
      await props.api.revoke()
      emit('expiry', null)
      info.value = 'Partner access revoked.'
    } else {
      const result = await props.api.invite()
      issued.value = result.token
      emit('expiry', result.expiresAt)
    }
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}

async function copy(value, label) {
  try {
    await navigator.clipboard.writeText(value)
    info.value = label + ' copied.'
  } catch {
    info.value = 'Copy unavailable. Select the value and copy it manually.'
  }
}
</script>

<template>
  <button class="admin-button" @click="dialog.showModal()"><UserPlus :size="16" />Partner access</button>
  <dialog ref="dialog" aria-labelledby="access-title" class="m-auto w-[min(440px,92vw)] rounded-lg bg-white p-6 text-inherit shadow-xl backdrop:bg-black/40"
    @cancel="busy && $event.preventDefault()" @close="issued = info = error = ''">
    <div class="flex items-center justify-between gap-4">
      <h2 id="access-title">Partner access</h2>
      <button class="admin-icon-button" aria-label="Close access panel" title="Close" :disabled="busy" @click="dialog.close()"><X :size="18" /></button>
    </div>
    <p class="my-4">For your existing partner only. She needs Vercel view access to this site, not an Admin login. Each code gives seven days of access to all existing and new drafts, never publishing rights.</p>
    <div class="grid gap-4">
      <label>Partner page
        <span class="mt-1 flex gap-2"><input readonly :value="url" /><button type="button" class="admin-icon-button" title="Copy partner address" aria-label="Copy partner address" @click="copy(url, 'Address')"><Copy :size="17" /></button></span>
      </label>
      <label v-if="issued">New code · copy before closing
        <span class="mt-1 flex gap-2"><input readonly type="password" :value="issued" /><button type="button" class="admin-icon-button" title="Copy code" aria-label="Copy code" @click="copy(issued, 'Code')"><Copy :size="17" /></button></span>
      </label>
      <p v-if="active" class="text-xs">Access expires {{ new Date(expires).toLocaleString() }}</p>
      <p v-if="info" role="status">{{ info }}</p>
      <p v-if="error" role="alert" class="text-red-800">{{ error }}</p>
      <div class="flex flex-wrap gap-2">
        <button class="admin-button admin-primary" :disabled="busy" @click="change(false)">{{ active ? 'Replace code' : 'Create code' }}</button>
        <button v-if="active" class="admin-button" :disabled="busy" @click="change(true)">Revoke access</button>
      </div>
    </div>
  </dialog>
</template>

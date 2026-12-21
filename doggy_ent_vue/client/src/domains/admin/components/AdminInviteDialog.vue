<script setup>
import { ref } from 'vue'
import { Copy, ShieldCheck, X } from '@lucide/vue'
import { createInvitation } from '../api/adminAccounts.api.js'

const emit = defineEmits(['created'])
defineProps({ adminEmail: { type: String, required: true } })
const dialog = ref(null)
const name = ref('')
const email = ref('')
const currentPassword = ref('')
const busy = ref(false)
const error = ref('')
const code = ref('')
const expires = ref('')
const copied = ref('')
const link = new URL('/admin/login?invite=1', window.location.origin).href

function clear() {
  name.value = email.value = currentPassword.value = code.value = expires.value = error.value = copied.value = ''
}

async function submit() {
  if (busy.value || code.value) return
  busy.value = true
  error.value = ''
  try {
    const secret = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('')
    const result = await createInvitation({ name: name.value, email: email.value, code: secret, currentPassword: currentPassword.value })
    code.value = secret
    expires.value = new Date(result.expiresAt).toLocaleString()
    emit('created')
  } catch (err) {
    error.value = err.message
  } finally {
    currentPassword.value = ''
    busy.value = false
  }
}

async function copy(value, label) {
  try {
    await navigator.clipboard.writeText(value)
    copied.value = label + ' copied.'
  } catch {
    copied.value = 'Select the text to copy it manually.'
  }
}
defineExpose({ open: () => dialog.value.showModal() })
</script>

<template>
  <dialog ref="dialog" class="m-auto max-h-[90dvh] w-[min(94vw,28rem)] rounded-lg bg-white p-0 text-[var(--admin-text)] shadow-xl backdrop:bg-black/40"
    aria-labelledby="invitation-title" @cancel="busy && $event.preventDefault()" @close="clear">
    <div class="flex items-center justify-between border-b border-[var(--admin-line)] px-5 py-4">
      <h2 id="invitation-title">{{ code ? 'Invitation ready' : 'Invite admin' }}</h2>
      <button class="admin-icon-button" :disabled="busy" aria-label="Close invitation" title="Close" @click="dialog.close()">
        <X :size="18" aria-hidden="true" />
      </button>
    </div>
    <form v-if="!code" class="grid gap-4 p-5" @submit.prevent="submit">
      <div class="flex items-start gap-2 rounded-md bg-[var(--admin-soft)] p-3">
        <ShieldCheck class="shrink-0" :size="18" aria-hidden="true" />
        <p><strong>Full admin access.</strong> This person can manage the entire store and invite other admins.</p>
      </div>
      <label class="admin-field">Full name
        <input v-model.trim="name" required maxlength="100" autocomplete="off" :disabled="busy" />
      </label>
      <label class="admin-field">Staff email
        <input v-model.trim="email" type="email" required maxlength="254" autocomplete="off" :disabled="busy" />
        <span class="admin-muted font-normal">Use an address that isn't registered with the store.</span>
      </label>
      <input type="text" class="sr-only" readonly tabindex="-1" autocomplete="username" aria-label="Your admin email" :value="adminEmail" />
      <label class="admin-field">Your admin password
        <input v-model="currentPassword" type="password" required autocomplete="current-password" :disabled="busy" />
      </label>
      <p class="admin-muted">You'll share a one-time code privately. No email will be sent.</p>
      <p v-if="error" class="admin-alert admin-error" role="alert">{{ error }}</p>
      <button type="submit" class="admin-button admin-primary" :disabled="busy || !name">
        {{ busy ? 'Creating invitation...' : 'Create invitation' }}
      </button>
    </form>
    <div v-else class="grid gap-4 p-5">
      <p class="[overflow-wrap:anywhere]">Share this link and code privately with <strong>{{ email }}</strong>. They'll choose their own password.</p>
      <div v-for="item in [{ label: 'Admin link', value: link }, { label: 'One-time code', value: code }]" :key="item.label">
        <h3>{{ item.label }}</h3>
        <div class="mt-1 flex items-center gap-2">
          <code class="min-w-0 grow select-all break-all rounded-md bg-stone-100 p-2 text-xs">{{ item.value }}</code>
          <button class="admin-icon-button" :title="'Copy ' + item.label" :aria-label="'Copy ' + item.label" @click="copy(item.value, item.label)">
            <Copy :size="16" aria-hidden="true" />
          </button>
        </div>
      </div>
      <p class="admin-muted">Expires {{ expires }}. You can't view the code again after closing.</p>
      <p v-if="copied" role="status" class="font-medium">{{ copied }}</p>
      <button class="admin-button admin-primary" @click="dialog.close()">Done</button>
    </div>
  </dialog>
</template>

<script setup>
import { onUnmounted, ref } from 'vue'
import { Mail } from '@lucide/vue'
import AccountTextField from './AccountTextField.vue'
import { sendCustomerVerificationEmail } from '../api/accountAuth.api.js'
import { normalizeAccountEmail, validateAccountEmail } from '../validators/account.validators.js'

const props = defineProps({ initialEmail: { type: String, default: '' }, callbackUrl: { type: String, default: '' } })
const email = ref(props.initialEmail)
const error = ref('')
const sent = ref('')
const busy = ref(false)
const cooldown = ref(false)
let timer
onUnmounted(() => clearTimeout(timer))

async function resend() {
  if (busy.value || cooldown.value) return
  error.value = validateAccountEmail(email.value)
  if (error.value) return
  busy.value = true
  try {
    await sendCustomerVerificationEmail({ email: normalizeAccountEmail(email.value), callbackURL: props.callbackUrl || undefined })
    sent.value = 'If this address has a pending account, look for a new link. It may take a minute.'
    cooldown.value = true
    timer = setTimeout(() => { cooldown.value = false }, 60_000)
  } catch (e) {
    error.value = e?.status === 429
      ? 'Please wait before requesting another link.'
      : 'We could not request a new link right now. Please try again later.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form novalidate class="space-y-3" :aria-busy="busy" @submit.prevent="resend">
    <AccountTextField v-if="!initialEmail" id="verification-email" v-model="email" label="Email address" type="email" autocomplete="email" :disabled="busy" :error="error" @update:model-value="sent = ''; error = ''" />
    <p v-if="error && initialEmail" class="text-sm text-red-700" role="alert">{{ error }}</p>
    <p v-if="sent" class="text-sm leading-relaxed text-stone-600" role="status">{{ sent }}</p>
    <button class="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-[#315bc5] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60" type="submit" :disabled="busy || cooldown">
      <Mail :size="17" aria-hidden="true" />{{ busy ? 'Requesting link...' : 'Send another link' }}
    </button>
  </form>
</template>

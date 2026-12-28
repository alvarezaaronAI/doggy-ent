<script setup>
import { ref } from 'vue'
import { acceptInvitation } from '../api/adminAccounts.api.js'

const emit = defineEmits(['accepted'])
const email = ref('')
const code = ref('')
const password = ref('')
const confirm = ref('')
const busy = ref(false)
const error = ref('')

async function accept() {
  if (busy.value) return
  if (password.value !== confirm.value) {
    error.value = 'The passwords do not match.'
    return
  }
  busy.value = true
  error.value = ''
  try {
    await acceptInvitation({ email: email.value, code: code.value, password: password.value })
    code.value = password.value = confirm.value = ''
    emit('accepted', email.value)
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <h1 class="mt-2 text-3xl font-extrabold text-[var(--brand-4)]">Accept admin invitation</h1>
  <form class="mt-6 grid gap-4" @submit.prevent="accept">
    <label class="grid gap-2 text-sm font-semibold">Staff email
      <input v-model.trim="email" type="email" required autocomplete="username" class="min-w-0 rounded-md border border-stone-300 bg-white px-3 py-3" />
    </label>
    <label class="grid gap-2 text-sm font-semibold">One-time code
      <input v-model.trim="code" required type="password" autocomplete="one-time-code" class="min-w-0 rounded-md border border-stone-300 bg-white px-3 py-3" />
    </label>
    <label class="grid gap-2 text-sm font-semibold">New password
      <input v-model="password" required type="password" autocomplete="new-password" minlength="12" maxlength="128" class="min-w-0 rounded-md border border-stone-300 bg-white px-3 py-3" />
      <span class="text-xs font-normal">At least 12 characters</span>
    </label>
    <label class="grid gap-2 text-sm font-semibold">Confirm new password
      <input v-model="confirm" required type="password" autocomplete="new-password" maxlength="128" class="min-w-0 rounded-md border border-stone-300 bg-white px-3 py-3" />
    </label>
    <p v-if="error" role="alert" class="text-sm text-red-800">{{ error }}</p>
    <button class="focus-ring rounded-md bg-emerald-400 px-4 py-3 font-bold text-[var(--brand-4)] hover:bg-emerald-300 disabled:opacity-60"
      :disabled="busy">{{ busy ? 'Creating account...' : 'Create admin account' }}</button>
    <RouterLink class="text-center text-sm font-semibold underline" to="/admin/login">Back to sign in</RouterLink>
  </form>
</template>

<template>
  <main class="min-h-screen bg-[var(--brand-5)] text-slate-900">
    <section class="mx-auto flex min-h-screen max-w-xl items-center px-6 py-10">
      <div class="section-panel w-full p-8 md:p-10">
        <p class="text-sm font-semibold uppercase tracking-[0.22em] text-emerald-400">Chase &amp; Evie Co. Admin</p>
        <AdminInvitationForm v-if="route.query.invite === '1'" @accepted="invitationAccepted" />
        <template v-else>
          <h1 class="mt-2 text-3xl font-extrabold text-[var(--brand-4)]">Admin Login</h1>
          <p class="mt-3 text-sm text-stone-400">
            Sign in to manage orders, products, promos, and donation campaigns.
          </p>

          <form class="mt-8 space-y-5" @submit.prevent="login">
            <label class="block">
              <span class="mb-2 block text-sm font-semibold text-[var(--brand-4)]">Email</span>
              <input
                v-model="email"
                type="email"
                autocomplete="username"
                required
                class="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-emerald-400"
                placeholder="Enter admin email"
              />
            </label>

            <label class="block">
              <span class="mb-2 block text-sm font-semibold text-[var(--brand-4)]">Password</span>
              <input
                v-model="password"
                type="password"
                autocomplete="current-password"
                required
                class="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-emerald-400"
                placeholder="Enter password"
              />
            </label>

            <div
              role="alert"
              aria-atomic="true"
              :class="message && messageType === 'error'
                ? 'rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800'
                : 'sr-only'"
            >
              {{ messageType === 'error' ? message : '' }}
            </div>
            <p
              v-if="message && messageType === 'success'"
              role="status"
              class="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-800"
            >{{ message }}</p>

            <button
              type="submit"
              class="focus-ring w-full rounded-xl bg-emerald-400 px-5 py-3 font-bold text-[var(--brand-4)] transition hover:bg-emerald-300 disabled:opacity-60"
              :disabled="isLoading"
            >
              {{ isLoading ? 'Signing in...' : 'Sign In' }}
            </button>
          </form>
          <RouterLink class="mt-5 block text-center text-sm font-semibold underline" to="/admin/login?invite=1" @click="password = ''; message = ''">Have an invitation?</RouterLink>
        </template>
      </div>
    </section>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loginAdmin } from '../api/adminSession.api.js'
import AdminInvitationForm from '../components/AdminInvitationForm.vue'
import { adminReturnPath } from '../validators/adminAuth.validator.js'

const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const isLoading = ref(false)
const message = ref('')
const messageType = ref('error')

async function invitationAccepted(address) {
  email.value = address
  password.value = ''
  messageType.value = 'success'
  message.value = 'Admin account created. Sign in with your new password.'
  await router.replace('/admin/login')
}

async function login() {
  isLoading.value = true
  message.value = ''
  messageType.value = 'error'

  try {
    await loginAdmin({ email: email.value, password: password.value })
    password.value = ''

    messageType.value = 'success'
    message.value = 'Signed in successfully.'

    const redirectTo = adminReturnPath(route.query.redirect)

    await router.push(redirectTo)
  } catch (error) {
    messageType.value = 'error'
    message.value = error.message || 'Unable to sign in.'
  } finally {
    isLoading.value = false
  }
}
</script>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Check, MailCheck } from '@lucide/vue'
import AccountShell from '../components/AccountShell.vue'
import AccountVerificationResend from '../components/AccountVerificationResend.vue'
import { confirmCustomerEmail } from '../api/accountAuth.api.js'
import { rememberCheckoutVerificationDraft } from '@checkout/utils/checkoutVerificationDraft.js'

const route = useRoute(), router = useRouter()
const checkout = computed(() => route.query.next === 'checkout')
const signIn = computed(() => ({ path: '/account/sign-in', query: { redirect: checkout.value ? '/checkout' : '/' } }))
function readProof(hash) {
  const proof = new URLSearchParams(hash.slice(1)).get('token')
  return proof?.length <= 2048 && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(proof) ? proof : ''
}
let token = readProof(route.hash)
let draft = new URLSearchParams(route.hash.slice(1)).get('draft')
const state = ref(token ? 'ready' : route.hash ? 'invalid' : 'request')
const invalidMessage = ref(null)
onMounted(() => watch(() => route.hash, hash => {
  if (!hash) return
  token = readProof(hash)
  draft = new URLSearchParams(hash.slice(1)).get('draft')
  state.value = token ? 'ready' : 'invalid'
  void router.replace({ path: route.path, query: checkout.value ? { next: 'checkout' } : {} })
}, { immediate: true }))

async function verify() {
  if (!token || !['ready', 'retry'].includes(state.value)) return
  const submittedToken = token
  const submittedDraft = draft
  state.value = 'busy'
  try {
    const result = await confirmCustomerEmail(submittedToken)
    if (token !== submittedToken || state.value !== 'busy') return
    if (result?.verified !== true) throw new Error('Verification was not confirmed.')
    token = ''
    if (checkout.value) rememberCheckoutVerificationDraft(submittedDraft)
    draft = ''
    state.value = 'verified'
  } catch (error) {
    if (token !== submittedToken || state.value !== 'busy') return
    if ([400, 401, 403].includes(error?.status)) {
      token = ''
      state.value = 'invalid'
      await nextTick()
      invalidMessage.value?.focus()
    } else state.value = 'retry'
  }
}
</script>

<template>
  <AccountShell :title="state === 'verified' ? 'Email verified' : 'Verify your email'" :show-nav="false" back-to="/" back-label="Back to the shop">
    <div v-if="state === 'verified'" class="space-y-5">
      <p class="auth-success flex items-center gap-3" role="status"><Check :size="22" aria-hidden="true" />{{ checkout ? 'Your account is ready. Sign in to pick up where you left off at checkout.' : 'Your account is ready. Sign in anytime, or go straight to the shop.' }}</p>
      <RouterLink v-if="checkout" class="auth-primary" :to="signIn">Sign in &amp; return to checkout <ArrowRight :size="18" aria-hidden="true" /></RouterLink>
      <RouterLink v-else class="auth-primary" to="/">Start shopping <ArrowRight :size="18" aria-hidden="true" /></RouterLink>
      <RouterLink v-if="checkout" class="auth-link" to="/checkout">Continue as a guest</RouterLink>
      <RouterLink v-else class="auth-link" :to="signIn">Sign in first</RouterLink>
    </div>
    <div v-else-if="state === 'invalid' || state === 'request'" class="space-y-4">
      <p v-if="state === 'invalid'" ref="invalidMessage" class="auth-alert" role="status" tabindex="-1">This link is invalid or expired. Request a fresh one below.</p>
      <p v-else class="auth-hint">Use the email address from signup to request a fresh link.</p>
      <AccountVerificationResend :callback-url="checkout ? '/checkout' : ''" />
    </div>
    <form v-else class="space-y-5" :aria-busy="state === 'busy'" @submit.prevent="verify">
      <p class="flex items-start gap-3"><MailCheck :size="22" class="shrink-0" aria-hidden="true" />Confirm your email address to activate your Chase &amp; Evie Co. account.</p>
      <p v-if="state === 'retry'" class="auth-alert" role="alert">We could not verify your email right now. Please try again.</p>
      <button class="auth-primary" type="submit" :disabled="state === 'busy'">{{ state === 'busy' ? 'Verifying...' : 'Verify my email' }} <ArrowRight :size="18" aria-hidden="true" /></button>
    </form>
  </AccountShell>
</template>

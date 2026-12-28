<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AccountEntry from '../components/AccountEntry.vue'
import { safeAccountReturn, takeProviderReturn } from '../utils/accountNavigation.js'
import { useAccountAuth } from '../composables/useAccountAuth.js'

const route = useRoute(), router = useRouter()
const fallback = ref('')
const redirect = computed(() => safeAccountReturn(route.query.redirect) || fallback.value)
const appleReturn = ref('')
const provider = computed(() => appleReturn.value && route.query.apple && !route.query.google ? 'apple' : 'google')
const providerStatus = computed(() => ['complete', 'not-completed'].includes(route.query[provider.value]) ? route.query[provider.value] : undefined)
const { loadSession } = useAccountAuth()
onMounted(async () => {
  // An Apple query alone must not hide other methods or trigger a session check.
  if (!route.query.google && ['complete', 'not-completed'].includes(route.query.apple)) {
    appleReturn.value = takeProviderReturn('apple')
  }
  if (providerStatus.value) {
    const previous = provider.value === 'apple' ? appleReturn.value : takeProviderReturn('google')
    if (provider.value === 'apple' || providerStatus.value === 'not-completed') fallback.value = previous
  }
  if (providerStatus.value === 'not-completed' && (route.query.error || route.query.error_description)) {
    await router.replace({ path: route.path, query: { [provider.value]: 'not-completed', ...(redirect.value && { redirect: redirect.value }) } })
  }
  if (providerStatus.value !== 'complete') return
  const user = await loadSession()
  if (providerStatus.value !== 'complete') return
  if (user?.role === 'CUSTOMER' && user.emailVerified === true) await router.replace(redirect.value || '/account')
  else await router.replace({ path: route.path, query: { [provider.value]: 'not-completed', ...(redirect.value && { redirect: redirect.value }) } })
})
</script>

<template>
  <AccountEntry :key="redirect" :redirect="redirect" :google-status="provider === 'google' ? providerStatus : undefined" :apple-status="provider === 'apple' ? providerStatus : undefined" @authenticated="target => router.replace(target)" />
</template>

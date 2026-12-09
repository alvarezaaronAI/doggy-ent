<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AccountEntry from '../components/AccountEntry.vue'
import { safeAccountReturn, takeGoogleReturn } from '../utils/accountNavigation.js'
import { useAccountAuth } from '../composables/useAccountAuth.js'

const route = useRoute(), router = useRouter()
const fallback = ref('')
const redirect = computed(() => safeAccountReturn(route.query.redirect) || fallback.value)
const googleStatus = computed(() => ['complete', 'not-completed'].includes(route.query.google) ? route.query.google : undefined)
const { loadSession } = useAccountAuth()
onMounted(async () => {
  if (googleStatus.value) {
    const previous = takeGoogleReturn()
    if (googleStatus.value === 'not-completed') fallback.value = previous
  }
  if (googleStatus.value === 'not-completed' && (route.query.error || route.query.error_description)) {
    await router.replace({ path: route.path, query: { google: 'not-completed', ...(redirect.value && { redirect: redirect.value }) } })
  }
  if (googleStatus.value !== 'complete') return
  const user = await loadSession()
  if (googleStatus.value !== 'complete') return
  if (user?.role === 'CUSTOMER' && user.emailVerified === true) await router.replace(redirect.value || '/account')
  else await router.replace({ path: route.path, query: { google: 'not-completed', ...(redirect.value && { redirect: redirect.value }) } })
})
</script>

<template>
  <AccountEntry :key="redirect" :redirect="redirect" :google-status="googleStatus" @authenticated="target => router.replace(target)" />
</template>

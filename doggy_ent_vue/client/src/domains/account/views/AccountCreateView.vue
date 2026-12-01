<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AccountEntry from '../components/AccountEntry.vue'
import { safeAccountReturn } from '../utils/accountNavigation.js'

const route = useRoute(), router = useRouter()
const redirect = computed(() => safeAccountReturn(route.query.redirect))
</script>

<template>
  <AccountEntry start-creating :key="redirect" :redirect="redirect" @authenticated="target => router.replace(target)" />
</template>

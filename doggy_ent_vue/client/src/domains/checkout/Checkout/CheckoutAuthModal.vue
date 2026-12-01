<script setup>
import AccountEntry from '@domains/account/components/AccountEntry.vue'
import { checkoutVerificationCallback } from '../utils/checkoutVerificationDraft.js'

const props = defineProps({ mode: { type: String, default: 'sign-in' }, customer: { type: Object, default: () => ({}) }, prepareVerification: Function })
const emit = defineEmits(['authenticated', 'close'])

async function prepareHandoff(email) {
  const draft = await props.prepareVerification?.(email)
  if (!draft) return null
  return { callbackURL: checkoutVerificationCallback(draft.key), save: draft.save }
}
</script>

<template>
  <AccountEntry in-dialog redirect="/checkout" :start-creating="mode === 'create'" :prefill="customer" :prepare-verification="prepareHandoff" @authenticated="(_, details) => emit('authenticated', details)" @close="emit('close')" />
</template>

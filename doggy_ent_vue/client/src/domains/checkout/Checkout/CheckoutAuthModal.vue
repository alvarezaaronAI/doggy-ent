<script setup>
import AccountEntry from '@domains/account/components/AccountEntry.vue'
import { validateAccountEmail } from '@domains/account/validators/account.validators.js'
import { checkoutVerificationCallback } from '../utils/checkoutVerificationDraft.js'

const props = defineProps({ mode: { type: String, default: 'sign-in' }, customer: { type: Object, default: () => ({}) }, prepareVerification: Function })
const emit = defineEmits(['authenticated', 'close'])

async function prepareHandoff(email) {
  const draft = await props.prepareVerification?.(email)
  if (!draft) return null
  return { callbackURL: checkoutVerificationCallback(draft.key), save: draft.save }
}

async function preserveGoogleCheckout(email) {
  const address = props.customer.email?.trim() || email
  if (validateAccountEmail(address) && ['firstName', 'lastName', 'phone', 'address1', 'address2', 'city', 'state', 'zip'].some(key => props.customer[key]?.trim())) {
    return 'Enter a valid email to keep your checkout details, or continue as a guest.'
  }
  const draft = await props.prepareVerification?.(address, { google: true })
  return draft?.save() ? '' : 'We couldn’t keep your checkout details for Google sign-in. Sign in with email or continue as a guest.'
}
</script>

<template>
  <AccountEntry in-dialog redirect="/checkout" :start-creating="mode === 'create'" :prefill="customer" :prepare-verification="prepareHandoff" :prepare-google="preserveGoogleCheckout" @authenticated="(_, details) => emit('authenticated', details)" @close="emit('close')" />
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { ArrowLeft, ArrowRight, Check, ExternalLink, Package, ShieldCheck } from '@lucide/vue'
import CommerceDialog from '@shared/components/CommerceDialog.vue'
import AccountShell from './AccountShell.vue'
import AccountPasswordField from './AccountPasswordField.vue'
import AccountTextField from './AccountTextField.vue'
import AccountFormErrors from './AccountFormErrors.vue'
import AccountPasswordGuidance from './AccountPasswordGuidance.vue'
import AccountVerificationResend from './AccountVerificationResend.vue'
import googleButton from '../../../assets/images/google-sign-in-button.png'
import { useAccountEntry } from '../composables/useAccountEntry.js'
import { accountRedirectQuery } from '../utils/accountNavigation.js'

const props = defineProps({
  inDialog: Boolean,
  startCreating: Boolean,
  redirect: String,
  prefill: Object,
  prepareVerification: Function,
  prepareGoogle: Function,
  googleStatus: String,
  appleStatus: String,
})
const emit = defineEmits(['authenticated', 'close'])
const redirectQuery = computed(() => accountRedirectQuery(props.redirect))
const checkout = computed(() => redirectQuery.value.redirect === '/checkout')
const backTo = computed(() => checkout.value ? ((props.googleStatus || props.appleStatus) === 'not-completed' ? '/checkout?google=guest' : '/checkout') : '/#shop')
const {
  creating, form, fullName, review, message, loading, accountCreated, verificationPending,
  credentialsRejected, needsEmailVerification, verificationCallback, errors, fieldStates,
  googleAvailable, appleAvailable, providerBusy, providerError, continueWithProvider, touch, submit, edit, switchMode,
} = useAccountEntry({
  creating: props.startCreating,
  redirect: props.redirect,
  prefill: props.prefill,
  prepareVerification: props.prepareVerification,
  prepareGoogle: props.prepareGoogle,
  onSuccess: (target, details) => emit('authenticated', target, details),
})
const title = computed(() => {
  if (!creating.value) return 'Welcome back'
  if (verificationPending.value) return 'Check your email'
  if (accountCreated.value) return 'Your account is created'
  return review.value ? 'Check your details' : 'Make yourself at home'
})
const subtitle = computed(() => {
  if (!creating.value) return 'Your orders, your details, and a little less typing next time.'
  if (verificationPending.value) return ''
  return review.value ? 'One last look before we create your account.' : 'A little less typing next time. Your orders and details, together.'
})
const signInLabel = computed(() => verificationPending.value ? 'Already verified? Sign in' : accountCreated.value ? 'Sign in to continue' : 'Sign in instead')
const shell = computed(() => props.inDialog ? CommerceDialog : AccountShell)
const shellProps = computed(() => props.inDialog
  ? { busy: loading.value, focusTitleOnChange: true }
  : { subtitle: subtitle.value, showNav: false, backTo: backTo.value, backLabel: checkout.value ? 'Back to checkout' : 'Back to the shop' })
const summary = ref(null)

async function submitForm() { await submit(); await nextTick(); summary.value?.focus() }
</script>

<template>
  <component :is="shell" :title="title" v-bind="shellProps" v-on="inDialog ? { close: () => emit('close') } : {}">
    <div :class="{ 'account-ui account-entry-dialog': inDialog }">
      <p v-if="inDialog && subtitle" class="mb-6 text-sm leading-relaxed text-stone-600">{{ subtitle }}</p>
      <p v-if="googleStatus === 'complete' || appleStatus === 'complete'" class="mb-5 text-sm" role="status">Checking your sign-in...</p>
      <p v-else-if="googleStatus === 'not-completed'" class="auth-alert mb-5" role="status">Google sign-in wasn’t completed. Try again or sign in with your email.</p>
      <p v-else-if="appleStatus === 'not-completed'" class="auth-alert mb-5" role="status">Apple sign-in wasn’t completed. Sign in with your usual method and connect Apple in your profile.</p>
      <div v-if="(googleAvailable || (appleAvailable && !creating)) && !review && !accountCreated && googleStatus !== 'complete' && appleStatus !== 'complete'" class="mb-5 space-y-4">
        <button v-if="appleAvailable && !creating" type="button" class="mx-auto flex min-h-11 w-[180px] max-w-full items-center justify-center gap-2 rounded-md bg-black text-sm font-medium text-white disabled:opacity-60"
          :disabled="loading" :aria-busy="providerBusy === 'apple'" @click="continueWithProvider('apple')">
          <i class="fa-brands fa-apple text-xl" aria-hidden="true"></i>Sign in with Apple
        </button>
        <button v-if="googleAvailable" type="button" class="mx-auto flex min-h-11 max-w-full items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60" :disabled="loading" :aria-busy="providerBusy === 'google'" @click="continueWithProvider('google')">
          <img :src="googleButton" width="180" height="40" alt="Sign in with Google" class="max-w-full" />
        </button>
        <p v-if="googleAvailable" class="text-center text-xs leading-relaxed text-stone-600">
          Google shares basic account details to sign you in.
          <RouterLink :to="{ path: '/privacy', hash: '#google-sign-in' }" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center gap-1 underline underline-offset-4">
            Google sign-in privacy <ExternalLink :size="12" aria-hidden="true" /><span class="sr-only"> (opens in a new tab)</span>
          </RouterLink>
        </p>
        <p v-if="providerError" class="auth-alert" role="alert">{{ providerError }}</p>
        <div class="flex items-center gap-3 text-xs text-stone-600"><span class="h-px flex-1 bg-stone-200" aria-hidden="true"></span>or use email<span class="h-px flex-1 bg-stone-200" aria-hidden="true"></span></div>
      </div>
      <template v-if="creating">
        <ol v-if="!accountCreated" class="auth-progress" aria-label="Create account progress"><li :aria-current="!review ? 'step' : undefined" :class="{ 'is-current': !review }"><span>1</span>Your details</li><li :aria-current="review ? 'step' : undefined" :class="{ 'is-current': review }"><span>2</span>Review &amp; create</li></ol>
        <form v-if="!accountCreated" novalidate class="space-y-5" :aria-busy="loading" @submit.prevent="submitForm">
          <AccountFormErrors ref="summary" :message="message" :errors="errors" :fields="{ firstName: 'create-first-name', email: 'create-email', confirmEmail: 'create-confirm-email', password: 'create-password', confirmPassword: 'create-confirm-password' }" />
          <fieldset v-if="!review" :disabled="loading" class="space-y-5">
            <div class="grid gap-x-4 sm:grid-cols-3">
              <AccountTextField id="create-first-name" v-model="form.firstName" label="First name" autocomplete="given-name" placeholder="Alex" :maxlength="100" :error="errors.firstName" :valid="fieldStates.firstName === 'valid'" @blur="touch('firstName')" />
              <AccountTextField id="create-middle-name" v-model="form.middleName" label="Middle name" autocomplete="additional-name" hint="Optional" :required="false" :maxlength="100" />
              <AccountTextField id="create-last-name" v-model="form.lastName" label="Last name" autocomplete="family-name" placeholder="Morgan" hint="Optional" :required="false" :maxlength="100" />
            </div>
            <AccountTextField id="create-email" v-model="form.email" name="email" label="Email address" type="email" autocomplete="username" placeholder="you@example.com" hint="You will use this email to sign in and recover your account." :error="errors.email" :valid="fieldStates.email === 'valid'" @blur="touch('email')" />
            <AccountTextField id="create-confirm-email" v-model="form.confirmEmail" name="confirm-email" label="Confirm email address" type="email" autocomplete="off" placeholder="Repeat your email address" hint="Enter the same address again." :error="errors.confirmEmail" :valid="fieldStates.confirmEmail === 'valid'" @blur="touch('confirmEmail')" />
            <AccountPasswordField id="create-password" v-model="form.password" autocomplete="new-password" placeholder="Create a password" hint="Use a unique passphrase. Password managers and paste work here." :error="errors.password" :valid="fieldStates.password === 'valid'" @blur="touch('password')" />
            <AccountPasswordField id="create-confirm-password" v-model="form.confirmPassword" label="Confirm password" autocomplete="new-password" placeholder="Repeat your password" hint="Enter it again so we can check for typing mistakes." :error="errors.confirmPassword" :valid="fieldStates.confirmPassword === 'valid'" @blur="touch('confirmPassword')" />
            <AccountPasswordGuidance :password="form.password" :confirmation="form.confirmPassword" />
          </fieldset>
          <div v-else class="space-y-5">
            <dl class="divide-y divide-stone-200 border-y border-stone-200"><div class="py-4"><dt class="auth-hint">Name</dt><dd class="mt-1 break-words font-semibold">{{ fullName }}</dd></div><div class="py-4"><dt class="auth-hint">Sign-in email</dt><dd class="mt-1 break-words font-semibold">{{ form.email }}</dd></div></dl>
            <p class="flex items-start gap-2 text-sm text-stone-600"><ShieldCheck :size="18" class="shrink-0" aria-hidden="true" />Your password stays private. No order is placed, and your bag is unchanged.</p>
            <button class="auth-link" type="button" :disabled="loading" @click="edit"><ArrowLeft :size="16" aria-hidden="true" />Edit details</button>
          </div>
          <button class="auth-primary" type="submit" :disabled="loading"><Check v-if="review && !loading" :size="18" aria-hidden="true" />{{ loading ? 'Creating your account...' : review ? 'Confirm & create account' : 'Review your details' }}<ArrowRight v-if="!review" :size="18" aria-hidden="true" /></button>
        </form>
        <div v-else-if="verificationPending" class="space-y-5">
          <p class="auth-success" role="status">Look for a verification link at <strong class="my-1 block [overflow-wrap:anywhere]">{{ form.email }}</strong> Verify your email before signing in.</p>
          <AccountVerificationResend :initial-email="form.email" :callback-url="verificationCallback" />
          <button v-if="inDialog" class="auth-primary" type="button" @click="emit('close')">Continue as a guest <ArrowRight :size="18" aria-hidden="true" /></button>
          <RouterLink v-else class="auth-primary" :to="checkout ? '/checkout' : '/'">{{ checkout ? 'Continue as a guest' : 'Keep shopping' }} <ArrowRight :size="18" aria-hidden="true" /></RouterLink>
        </div>
        <p v-else class="auth-alert" role="status">{{ message }}</p>
        <p class="auth-hint mt-5">Your account does not sign you up for marketing. Read our <RouterLink to="/privacy" class="underline underline-offset-4" :target="inDialog ? '_blank' : undefined" :rel="inDialog ? 'noopener' : undefined">privacy information<template v-if="inDialog"> <ExternalLink :size="12" class="inline-block align-text-bottom" aria-hidden="true" /><span class="sr-only"> (opens in a new tab)</span></template></RouterLink>.</p>
        <div class="mt-6 border-t border-stone-200 pt-4 text-center"><p v-if="!accountCreated" class="text-sm text-stone-600">Already have an account?</p><button v-if="inDialog" type="button" class="auth-link" :disabled="loading" @click="switchMode(false)">{{ signInLabel }}</button><RouterLink v-else class="auth-link" :to="{ path: '/account/sign-in', query: redirectQuery }">{{ signInLabel }}</RouterLink></div>
        <p v-if="inDialog && !verificationPending" class="auth-hint mt-4 text-center"><button type="button" class="underline underline-offset-4" :disabled="loading" @click="emit('close')">Continue as a guest</button></p>
      </template>
      <template v-else>
        <form novalidate class="space-y-5" :aria-busy="loading" @submit.prevent="submitForm">
          <AccountFormErrors ref="summary" :message="message" :errors="errors" :fields="{ email: 'signin-email', password: 'signin-password' }" />
          <fieldset :disabled="loading" class="space-y-5">
            <AccountTextField id="signin-email" v-model="form.email" name="email" label="Email address" type="email" autocomplete="username" placeholder="you@example.com" hint="Use the email address you created your account with." :error="errors.email" :valid="fieldStates.email === 'valid'" :invalid="credentialsRejected" @blur="touch('email')" />
            <AccountPasswordField id="signin-password" v-model="form.password" hint="Your password is case-sensitive." :error="errors.password" :invalid="credentialsRejected" @blur="touch('password')" />
          </fieldset>
          <div class="flex justify-end">
            <RouterLink class="auth-link" :to="{ path: '/account/forgot-password', query: redirectQuery }" :target="inDialog ? '_blank' : undefined" :rel="inDialog ? 'noopener' : undefined">
              Forgot your password?<ExternalLink v-if="inDialog" :size="14" aria-hidden="true" /><span v-if="inDialog" class="sr-only"> (opens in a new tab)</span>
            </RouterLink>
          </div>
          <button class="auth-primary" type="submit" :disabled="loading">{{ loading ? 'Signing you in...' : checkout ? 'Sign in & return to checkout' : 'Sign in' }}<ArrowRight v-if="!loading" :size="18" aria-hidden="true" /></button>
        </form>
        <div v-if="needsEmailVerification" class="mt-3">
          <AccountVerificationResend v-if="inDialog" :key="form.email" :initial-email="form.email" :callback-url="verificationCallback" />
          <RouterLink v-else class="auth-link" :to="{ path: '/account/verify-email', query: checkout ? { next: 'checkout' } : {} }">Request a new verification link</RouterLink>
        </div>
        <div class="mt-6 border-t border-stone-200 pt-4 text-center"><p class="text-sm text-stone-600">New to Chase &amp; Evie?</p><button v-if="inDialog" type="button" class="auth-link" :disabled="loading" @click="switchMode(true)">Create an account</button><RouterLink v-else class="auth-link" :to="{ path: '/account/create', query: redirectQuery }">Create an account</RouterLink></div>
        <div class="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-stone-100 pt-5 text-xs text-stone-600"><span class="inline-flex items-center gap-2"><Package :size="16" aria-hidden="true" />Order history</span><span class="inline-flex items-center gap-2"><ShieldCheck :size="16" aria-hidden="true" />Your bag stays with you</span></div>
        <p class="auth-hint mt-4 text-center"><button v-if="inDialog" type="button" class="underline underline-offset-4" :disabled="loading" @click="emit('close')">Continue as a guest</button><RouterLink v-else :to="backTo" class="underline underline-offset-4">{{ checkout ? 'Continue as a guest' : 'Keep shopping' }}</RouterLink>. An account is always optional.</p>
      </template>
    </div>
  </component>
</template>

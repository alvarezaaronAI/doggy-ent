import { computed, onMounted, onScopeDispose, reactive, ref, watch } from 'vue'
import { fetchCustomerAuthReadiness, startCustomerApple, startCustomerGoogleSignIn } from '../api/accountAuth.api.js'
import { useAccountAuth } from './useAccountAuth.js'
import { joinAccountName, normalizeAccountEmail, validateAccountEntryFields } from '../validators/account.validators.js'
import { rememberProviderReturn, safeAccountReturn } from '../utils/accountNavigation.js'
import { useAccountFieldValidation } from './useAccountFieldValidation.js'

export function accountEntryError(error, creating = false) {
  if (error?.code === 'EMAIL_NOT_VERIFIED' && !creating) return 'Verify your email before signing in.'
  if (error?.status === 503 && creating) return 'Account signup is temporarily unavailable. You can still shop and check out as a guest.'
  if (error?.status === 429) return 'Too many attempts. Please wait a few minutes and try again.'
  if (/browser session could not be confirmed/.test(error?.message || '')) return 'We could not keep you signed in. Please check your browser cookie settings and try again. Your bag is unchanged.'
  if (error?.status === 401 && !creating) return 'The email or password is not right. Try again or reset your password.'
  return creating ? 'We could not create your account. Check your details, or sign in if you already have an account.' : 'We could not sign you in. Check your details and connection, then try again.'
}

export function useAccountEntry({ creating: initialCreating = false, redirect, onSuccess, prefill = {}, prepareVerification, prepareGoogle }) {
  const auth = useAccountAuth()
  const creating = ref(initialCreating)
  const form = reactive({
    firstName: prefill.firstName || '', middleName: '', lastName: prefill.lastName || '',
    email: prefill.email || '', confirmEmail: '', password: '', confirmPassword: '',
  })
  const fullName = computed(() => joinAccountName(form))
  const review = ref(false), serverMessage = ref(''), busy = ref(false), accountCreated = ref(false), credentialsRejected = ref(false)
  const verificationPending = ref(false)
  const needsEmailVerification = ref(false)
  const validation = useAccountFieldValidation(() => validateAccountEntryFields(form, creating.value))
  const message = computed(() => serverMessage.value || validation.firstError.value)
  const loading = computed(() => busy.value)
  const target = safeAccountReturn(redirect) || '/account'
  const defaultCallback = target === '/checkout' ? target : ''
  const submittedEmails = new Set()
  const verificationHandoff = ref(null)
  const verificationCallback = computed(() => verificationHandoff.value?.email === normalizeAccountEmail(form.email)
    ? verificationHandoff.value.callbackURL
    : defaultCallback)
  let active = true
  const googleAvailable = ref(false), appleAvailable = ref(false), providerBusy = ref(''), providerError = ref('')
  onMounted(async () => {
    try {
      const readiness = await fetchCustomerAuthReadiness()
      if (active) googleAvailable.value = readiness?.googleSignInOrigin === window.location.origin
      if (active) appleAvailable.value = readiness?.appleSignInOrigin === window.location.origin
    } catch { /* Email sign-in and guest checkout remain available. */ }
  })
  async function continueWithProvider(provider) {
    const apple = provider === 'apple'
    const available = apple ? appleAvailable.value && !creating.value : googleAvailable.value
    if (!available || busy.value || accountCreated.value || review.value) return
    busy.value = true; providerBusy.value = provider; providerError.value = ''
    try {
      const url = apple ? await startCustomerApple() : await startCustomerGoogleSignIn(target)
      const blocked = active && prepareGoogle ? await prepareGoogle(normalizeAccountEmail(form.email)) : ''
      if (blocked) {
        providerError.value = blocked
        return
      }
      if (active) {
        rememberProviderReturn(target, provider)
        window.location.assign(url)
      }
    } catch {
      if (active) providerError.value = (apple ? 'Apple' : 'Google') + ' sign-in could not start. Try again or use your email.'
    } finally { busy.value = false; providerBusy.value = '' }
  }
  watch(() => Object.values(form), () => { credentialsRejected.value = false; serverMessage.value = '' }, { flush: 'sync' })
  watch(() => normalizeAccountEmail(form.email), () => { needsEmailVerification.value = false }, { flush: 'sync' })
  function clearPasswords() { form.password = ''; form.confirmPassword = '' }
  function switchMode(nextCreating) {
    if (busy.value) return
    creating.value = nextCreating
    review.value = false
    accountCreated.value = false
    verificationPending.value = false
    clearPasswords()
    form.confirmEmail = ''
    serverMessage.value = ''
    needsEmailVerification.value = false
    credentialsRejected.value = false
    validation.clear()
  }
  async function submit() {
    if (busy.value || accountCreated.value) return
    serverMessage.value = ''; credentialsRejected.value = false; needsEmailVerification.value = false
    if (!validation.check()) return
    form.email = normalizeAccountEmail(form.email)
    const isSignup = creating.value
    if (isSignup && !review.value) { review.value = true; return }
    const credentials = { email: form.email, password: form.password }
    busy.value = true
    try {
      let user
      if (isSignup) {
        if (submittedEmails.has(credentials.email)) {
          accountCreated.value = true
          clearPasswords()
          serverMessage.value = 'An account was already requested for this email. Sign in to continue, or request a new verification link.'
          return
        }
        const name = fullName.value
        const handoff = prepareVerification ? await prepareVerification(credentials.email) : null
        if (!active) return
        const callbackURL = handoff?.callbackURL || defaultCallback
        user = await auth.signUp({ ...credentials, name, ...(callbackURL ? { callbackURL } : {}) })
        submittedEmails.add(credentials.email)
        accountCreated.value = true
        if (user?.verificationPending === true) {
          handoff?.save()
          if (active) {
            verificationHandoff.value = { email: credentials.email, callbackURL }
            verificationPending.value = true
          }
          validation.clear()
          clearPasswords()
          return
        }
      } else user = await auth.signIn(credentials)
      if (!user) {
        if (isSignup) { validation.clear(); clearPasswords() }
        serverMessage.value = isSignup ? 'Your account was created, but we could not keep you signed in. Sign in to continue; please do not create the account again. Your bag is unchanged.' : 'We could not confirm your sign-in. Please check your browser cookie settings and try again. Your bag is unchanged.'
        return
      }
      validation.clear()
      clearPasswords()
      if (active) await onSuccess(target, { firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: credentials.email })
    } catch (error) {
      if (active) {
        credentialsRejected.value = !isSignup && error?.status === 401
        needsEmailVerification.value = !isSignup && error?.code === 'EMAIL_NOT_VERIFIED'
        serverMessage.value = accountCreated.value ? 'Your account is created. Sign in to continue; your bag is unchanged.' : accountEntryError(error, isSignup)
      }
    }
    finally { busy.value = false }
  }
  function edit() { if (!busy.value) { review.value = false; serverMessage.value = '' } }
  onScopeDispose(() => { active = false; clearPasswords() })
  return { creating, form, fullName, review, message, loading, accountCreated, credentialsRejected, verificationPending, needsEmailVerification, verificationCallback, googleAvailable, appleAvailable, providerBusy, providerError, continueWithProvider, errors: validation.errors, fieldStates: validation.states, touch: validation.touch, submit, edit, switchMode }
}

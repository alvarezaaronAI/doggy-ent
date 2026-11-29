import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import { useAccountAuth } from './useAccountAuth.js'
import { joinAccountName, normalizeAccountEmail, validateAccountEntryFields } from '../validators/account.validators.js'
import { safeAccountReturn } from '../utils/accountNavigation.js'
import { useAccountFieldValidation } from './useAccountFieldValidation.js'

export function accountEntryError(error, creating = false) {
  if (error?.code === 'EMAIL_NOT_VERIFIED' && !creating) return 'Verify your email before signing in.'
  if (error?.status === 503 && creating) return 'Account signup is temporarily unavailable. You can still shop and check out as a guest.'
  if (error?.status === 429) return 'Too many attempts. Please wait a few minutes and try again.'
  if (/browser session could not be confirmed/.test(error?.message || '')) return 'We could not keep you signed in. Please check your browser cookie settings and try again. Your bag is unchanged.'
  if (error?.status === 401 && !creating) return 'The email or password is not right. Try again or reset your password.'
  return creating ? 'We could not create your account. Check your details, or sign in if you already have an account.' : 'We could not sign you in. Check your details and connection, then try again.'
}

export function useAccountEntry({ creating = false, redirect, onSuccess }) {
  const auth = useAccountAuth()
  const form = reactive({ firstName: '', middleName: '', lastName: '', email: '', confirmEmail: '', password: '', confirmPassword: '' })
  const fullName = computed(() => joinAccountName(form))
  const review = ref(false), serverMessage = ref(''), busy = ref(false), accountCreated = ref(false), credentialsRejected = ref(false)
  const verificationPending = ref(false)
  const needsEmailVerification = ref(false)
  const validation = useAccountFieldValidation(() => validateAccountEntryFields(form, creating))
  const message = computed(() => serverMessage.value || validation.firstError.value)
  const loading = computed(() => busy.value)
  const target = safeAccountReturn(redirect) || '/account'
  let active = true
  watch(() => Object.values(form), () => { credentialsRejected.value = false; needsEmailVerification.value = false; serverMessage.value = '' }, { flush: 'sync' })
  async function submit() {
    if (busy.value || accountCreated.value) return
    serverMessage.value = ''; credentialsRejected.value = false; needsEmailVerification.value = false
    if (!validation.check()) return
    form.email = normalizeAccountEmail(form.email)
    if (creating && !review.value) { review.value = true; return }
    busy.value = true
    try {
      let user
      if (creating) {
        user = await auth.signUp({ name: fullName.value, email: form.email, password: form.password, ...(target === '/checkout' ? { callbackURL: target } : {}) })
        accountCreated.value = true
      } else user = await auth.signIn({ email: form.email, password: form.password })
      if (!user) {
        serverMessage.value = creating ? 'Your account was created, but we could not keep you signed in. Sign in to continue; please do not create the account again. Your bag is unchanged.' : 'We could not confirm your sign-in. Please check your browser cookie settings and try again. Your bag is unchanged.'
        return
      }
      validation.clear()
      form.password = ''; form.confirmPassword = ''
      if (creating && user.verificationPending === true) {
        if (active) verificationPending.value = true
        return
      }
      if (active) await onSuccess(target)
    } catch (error) {
      if (active) {
        credentialsRejected.value = !creating && error?.status === 401
        needsEmailVerification.value = !creating && error?.code === 'EMAIL_NOT_VERIFIED'
        serverMessage.value = accountCreated.value ? 'Your account is created. Sign in to continue; your bag is unchanged.' : accountEntryError(error, creating)
      }
    }
    finally { busy.value = false }
  }
  function edit() { if (!busy.value) { review.value = false; serverMessage.value = '' } }
  onScopeDispose(() => { active = false; form.password = ''; form.confirmPassword = '' })
  return { form, fullName, review, message, loading, accountCreated, credentialsRejected, verificationPending, needsEmailVerification, errors: validation.errors, fieldStates: validation.states, touch: validation.touch, submit, edit, target }
}

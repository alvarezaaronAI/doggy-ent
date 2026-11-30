import { computed, reactive, ref } from 'vue'
import { useAccountAuth } from '@domains/account/composables/useAccountAuth.js'
import { joinAccountName, normalizeAccountEmail, validateAccountEntryFields, validateSignInForm } from '@domains/account/validators/account.validators.js'
import { checkoutVerificationCallback } from '../utils/checkoutVerificationDraft.js'
export function useCheckoutAuth(mode, customer, authenticated, prepareVerification) {
  const auth = useAccountAuth()
  const activeMode = ref(mode), review = ref(false), message = ref('')
  const verificationPending = ref(false), needsEmailVerification = ref(false)
  const verificationDraft = ref(null)
  const submitting = ref(false)
  const loading = computed(() => submitting.value || auth.loading.value)
  const submittedEmails = new Set()
  const form = reactive({ firstName: customer.firstName || '', middleName: '', lastName: customer.lastName || '', email: customer.email || '', confirmEmail: '', password: '', confirmPassword: '' })
  const callbackUrl = computed(() => checkoutVerificationCallback(
    verificationDraft.value?.email === normalizeAccountEmail(form.email) ? verificationDraft.value.key : '',
  ))
  const fullName = computed(() => joinAccountName(form))
  const creating = computed(() => activeMode.value === 'create')
  function switchMode(value) { activeMode.value = value; review.value = false; message.value = ''; verificationPending.value = false; needsEmailVerification.value = false; form.password = ''; form.confirmPassword = '' }
  function validation() {
    if (!creating.value) return validateSignInForm(form)
    return Object.values(validateAccountEntryFields(form, true)).find(Boolean) || ''
  }
  async function submit() {
    if (loading.value || verificationPending.value) return
    needsEmailVerification.value = false
    message.value = validation()
    if (message.value) return
    if (creating.value && !review.value) { review.value = true; return }
    const credentials = { email: normalizeAccountEmail(form.email), password: form.password }
    submitting.value = true
    try {
      let user
      if (creating.value && !submittedEmails.has(credentials.email)) {
        const draft = prepareVerification ? await prepareVerification(credentials.email) : null
        verificationDraft.value = draft ? { email: credentials.email, key: draft.key } : null
        user = await auth.signUp({ ...credentials, name: fullName.value, callbackURL: callbackUrl.value })
        submittedEmails.add(credentials.email)
        if (user?.verificationPending === true) {
          draft?.save()
          form.password = ''; form.confirmPassword = ''
          form.email = credentials.email
          verificationPending.value = true
          return
        }
        verificationDraft.value = null
      } else user = await auth.signIn(credentials)
      if (!user && creating.value) user = await auth.signIn(credentials)
      if (!user) throw new Error('Your session could not be confirmed. Sign in again; your bag and checkout details are unchanged.')
      form.password = ''; form.confirmPassword = ''
      authenticated({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: credentials.email })
    } catch (error) {
      needsEmailVerification.value = error?.code === 'EMAIL_NOT_VERIFIED'
      message.value = needsEmailVerification.value ? 'Verify your email before signing in.' : error.message || 'Unable to sign in.'
    } finally { submitting.value = false }
  }
  return { form, fullName, creating, review, message, loading, verificationPending, needsEmailVerification, callbackUrl, switchMode, submit }
}

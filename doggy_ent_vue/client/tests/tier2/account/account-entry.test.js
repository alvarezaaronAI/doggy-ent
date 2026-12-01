import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { createApplicationRouter } from '../../../src/app/router/createApplicationRouter.js'
const auth = vi.hoisted(() => ({ signIn: vi.fn(), signUp: vi.fn(), loading: { value: false } }))
vi.mock('../../../src/domains/account/composables/useAccountAuth.js', () => ({ useAccountAuth: () => auth }))
import { useAccountEntry, accountEntryError } from '../../../src/domains/account/composables/useAccountEntry.js'
import { accountRedirectQuery, safeAccountReturn } from '../../../src/domains/account/utils/accountNavigation.js'
import { validateAccountEntryFields, validateCreateAccountForm, validateSignInForm } from '../../../src/domains/account/validators/account.validators.js'
function setup(options = {}) {
  const scope = effectScope(), onSuccess = vi.fn()
  const state = scope.run(() => useAccountEntry({ onSuccess, ...options }))
  Object.assign(state.form, { firstName: 'Fixture', lastName: 'Person', email: ' Fixture@Example.test ', confirmEmail: 'fixture@example.test', password: 'fixture-password-123', confirmPassword: 'fixture-password-123' })
  return { state, scope, onSuccess }
}
function setupCheckout(creating, prefill, prepareVerification) {
  const scope = effectScope(), authenticated = vi.fn()
  const checkout = scope.run(() => useAccountEntry({ creating, prefill, redirect: '/checkout', onSuccess: authenticated, prepareVerification }))
  return { checkout, scope, authenticated }
}
beforeEach(() => vi.resetAllMocks())
describe('safe account destinations', () => {
  it('does not hand a verification fragment to the page anchor selector', () => {
    const router = createApplicationRouter({ routes: [], history: createMemoryHistory() })
    expect(router.options.scrollBehavior({ name: 'account-verify-email', hash: '#token=fictional-proof' })).toEqual({ top: 0 })
  })
  it.each(['https://outside.test', '//outside.test', '/\\outside.test', '/admin', '/api/private', '/account/sign-in', '/account/reset-password', '/account/verify-email', ['//outside.test'], '/x\n/evil'])('rejects unsafe/auth-loop return %s', value => expect(safeAccountReturn(value)).toBe(''))
  it('preserves checkout and safe local query/anchors without inventing an external destination', () => {
    expect(safeAccountReturn('/checkout')).toBe('/checkout')
    expect(accountRedirectQuery('/account/orders?status=PAID#recent')).toEqual({ redirect: '/account/orders?status=PAID#recent' })
    expect(accountRedirectQuery('//outside.test')).toEqual({})
  })
})
describe('reviewed, session-confirmed account entry', () => {
  it('shows field errors only after blur or submit, then clears them as details are corrected', async () => {
    const { state, scope } = setup({ creating: true })
    Object.assign(state.form, { firstName: '', lastName: '', email: '', confirmEmail: '', password: '', confirmPassword: '' })
    expect(state.errors.value).toEqual({})
    expect(state.fieldStates.value).toEqual({})
    state.touch('email'); expect(Object.keys(state.errors.value)).toEqual(['email'])
    expect(state.fieldStates.value.email).toBe('invalid')
    expect(state.message.value).toBe('')
    await state.submit()
    expect(Object.keys(state.errors.value)).toEqual(['firstName', 'email', 'confirmEmail', 'password', 'confirmPassword'])
    expect(auth.signUp).not.toHaveBeenCalled()
    Object.assign(state.form, { firstName: 'Renée', lastName: 'O’Connor', email: 'person@example.test', confirmEmail: 'person@example.test', password: 'a unique passphrase', confirmPassword: 'a unique passphrase' })
    expect(state.errors.value).toEqual({}); expect(state.message.value).toBe('')
    expect(Object.values(state.fieldStates.value)).toEqual(['valid', 'valid', 'valid', 'valid', 'valid'])
    await state.submit(); expect(state.review.value).toBe(true); scope.stop()
  })
  it('does not assume which credential is wrong, and removes server-error styling when edited', async () => {
    const { state, scope } = setup()
    auth.signIn.mockRejectedValue({ status: 401 })
    await state.submit()
    expect(state.credentialsRejected.value).toBe(true)
    expect(state.errors.value).toEqual({})
    expect(state.message.value).toContain('email or password')
    state.form.password = 'another fixture password'; await nextTick()
    expect(state.credentialsRejected.value).toBe(false); expect(state.message.value).toBe('')
    scope.stop()
  })
  it('accepts single/full Unicode names without inventing required name parts', () => {
    for (const name of ['Alex', '李 明', 'Renée O’Connor', 'María del Carmen García']) {
      expect(validateAccountEntryFields({ firstName: name, email: 'person@example.test', confirmEmail: 'PERSON@EXAMPLE.TEST', password: 'a unique passphrase', confirmPassword: 'a unique passphrase' }, true)).toEqual({ firstName: '', email: '', confirmEmail: '', password: '', confirmPassword: '' })
    }
    expect(validateAccountEntryFields({ firstName: 'A', lastName: 'a'.repeat(100) }, true).firstName).toContain('shorter')
  })
  it('reviews name/email before a signup and only sends the identity allowlist', async () => {
    const { state, onSuccess, scope } = setup({ creating: true, redirect: '/checkout' })
    state.form.middleName = '  Q.  '
    await state.submit()
    expect(state.review.value).toBe(true); expect(auth.signUp).not.toHaveBeenCalled()
    auth.signUp.mockResolvedValue({ id: 'customer-fixture' })
    await state.submit()
    expect(auth.signUp).toHaveBeenCalledWith({ name: 'Fixture Q. Person', email: 'fixture@example.test', password: 'fixture-password-123', callbackURL: '/checkout' })
    expect(onSuccess).toHaveBeenCalledWith('/checkout', { firstName: 'Fixture', lastName: 'Person', email: 'fixture@example.test' })
    expect(state.form.password).toBe(''); expect(state.message.value).toBe(''); expect(state.errors.value).toEqual({}); expect(state.fieldStates.value).toEqual({}); scope.stop()
  })
  it('blocks an email typo and keeps a pending signup off protected account routes', async () => {
    const { state, onSuccess, scope } = setup({ creating: true, redirect: '/checkout' })
    state.form.confirmEmail = 'wrong@example.test'
    await state.submit()
    expect(state.errors.value.confirmEmail).toContain('do not match')
    expect(state.review.value).toBe(false)
    state.form.confirmEmail = ' FIXTURE@EXAMPLE.TEST '
    auth.signUp.mockResolvedValue({ verificationPending: true })
    await state.submit()
    await state.submit()
    expect(state.verificationPending.value).toBe(true)
    expect(state.form.password).toBe('')
    expect(onSuccess).not.toHaveBeenCalled()
    scope.stop()
  })
  it('shows email verification recovery without marking correct credentials invalid', async () => {
    const { state, scope } = setup()
    auth.signIn.mockRejectedValue({ status: 403, code: 'EMAIL_NOT_VERIFIED' })
    await state.submit()
    expect(state.needsEmailVerification.value).toBe(true)
    expect(state.credentialsRejected.value).toBe(false)
    expect(state.message.value).toContain('Verify your email')
    scope.stop()
  })
  it('keeps checkout signed out and available for a pending signup', async () => {
    const { checkout, authenticated, scope } = setupCheckout(true, { firstName: 'Fixture', lastName: 'Customer' })
    Object.assign(checkout.form, { middleName: 'QA', email: 'fixture@example.test', confirmEmail: 'wrong@example.test', password: 'fixture-password-123', confirmPassword: 'fixture-password-123' })
    await checkout.submit()
    expect(checkout.message.value).toContain('Email addresses do not match')
    checkout.form.confirmEmail = checkout.form.email
    await checkout.submit()
    expect(checkout.review.value).toBe(true)
    auth.signUp.mockResolvedValue({ verificationPending: true })
    await checkout.submit()
    expect(checkout.verificationPending.value).toBe(true)
    expect(checkout.form.password).toBe('')
    expect(auth.signUp).toHaveBeenCalledWith({ name: 'Fixture QA Customer', email: 'fixture@example.test', password: 'fixture-password-123', callbackURL: '/checkout' })
    expect(auth.signIn).not.toHaveBeenCalled()
    expect(authenticated).not.toHaveBeenCalled()
    scope.stop()
  })
  it('keeps the checkout modal open on sign-in when email verification is required', async () => {
    const { checkout, authenticated, scope } = setupCheckout(false, { email: 'fixture@example.test', password: 'not copied' })
    expect(checkout.form.password).toBe('')
    checkout.form.password = 'fixture-password-123'
    auth.signIn.mockRejectedValue({ code: 'EMAIL_NOT_VERIFIED' })
    await checkout.submit()
    expect(checkout.needsEmailVerification.value).toBe(true)
    expect(checkout.form.email).toBe('fixture@example.test')
    expect(authenticated).not.toHaveBeenCalled()
    checkout.form.password = 'edited-fixture-password'
    expect(checkout.needsEmailVerification.value).toBe(true)
    checkout.form.email = 'different@example.test'
    expect(checkout.needsEmailVerification.value).toBe(false)
    checkout.switchMode(true)
    expect(checkout.needsEmailVerification.value).toBe(false)
    expect(checkout.form.password).toBe('')
    scope.stop()
  })
  it('allows checkout to create a different account after another signup goes pending', async () => {
    const { checkout, scope } = setupCheckout(true, { firstName: 'Fixture', lastName: 'Customer' })
    const enter = email => Object.assign(checkout.form, { email, confirmEmail: email, password: 'fixture-password-123', confirmPassword: 'fixture-password-123' })
    auth.signUp.mockResolvedValue({ verificationPending: true })
    enter('first@example.test')
    await checkout.submit(); await checkout.submit()
    checkout.switchMode(false); checkout.switchMode(true)
    enter('first@example.test')
    await checkout.submit(); await checkout.submit()
    expect(auth.signUp).toHaveBeenCalledOnce()
    checkout.switchMode(false); checkout.switchMode(true)
    enter('second@example.test')
    await checkout.submit(); await checkout.submit()
    expect(auth.signUp.mock.calls.map(([fields]) => fields.email)).toEqual(['first@example.test', 'second@example.test'])
    expect(auth.signIn).not.toHaveBeenCalled()
    expect(checkout.verificationPending.value).toBe(true)
    scope.stop()
  })
  it('captures checkout details before signup, blocks double-submit and keeps the callback for resend', async () => {
    const key = 'ab'.repeat(32)
    let prepared
    const prepare = vi.fn(() => new Promise(resolve => { prepared = resolve }))
    const { checkout, scope } = setupCheckout(true, { firstName: 'Fixture', email: 'fixture@example.test' }, prepare)
    Object.assign(checkout.form, { confirmEmail: 'fixture@example.test', password: 'fixture-password-123', confirmPassword: 'fixture-password-123' })
    auth.signUp.mockResolvedValue({ verificationPending: true })
    await checkout.submit()
    const pending = checkout.submit()
    await checkout.submit()
    checkout.switchMode(false)
    expect(checkout.creating.value).toBe(true)
    expect(prepare).toHaveBeenCalledExactlyOnceWith('fixture@example.test')
    expect(auth.signUp).not.toHaveBeenCalled()
    const save = vi.fn()
    prepared({ callbackURL: '/checkout#draft=' + key, save })
    await pending
    expect(auth.signUp).toHaveBeenCalledOnce()
    expect(save).toHaveBeenCalledOnce()
    expect(auth.signUp).toHaveBeenCalledWith(expect.objectContaining({ callbackURL: '/checkout#draft=' + key }))
    checkout.switchMode(false)
    expect(checkout.verificationCallback.value).toBe('/checkout#draft=' + key)
    checkout.form.email = 'another@example.test'
    expect(checkout.verificationCallback.value).toBe('/checkout')
    scope.stop()
  })
  it('does not save a checkout draft when signup does not require verification', async () => {
    const save = vi.fn()
    const prepare = vi.fn(async () => ({ callbackURL: '/checkout#draft=' + 'ab'.repeat(32), save }))
    const { checkout, authenticated, scope } = setupCheckout(true, { firstName: 'Fixture', email: 'fixture@example.test' }, prepare)
    Object.assign(checkout.form, { confirmEmail: 'fixture@example.test', password: 'fixture-password-123', confirmPassword: 'fixture-password-123' })
    auth.signUp.mockResolvedValue({ id: 'existing-signup-behavior' })
    await checkout.submit()
    await checkout.submit()
    expect(prepare).toHaveBeenCalledOnce()
    expect(save).not.toHaveBeenCalled()
    expect(checkout.verificationCallback.value).toBe('/checkout')
    expect(authenticated).toHaveBeenCalledExactlyOnceWith('/checkout', { firstName: 'Fixture', lastName: '', email: 'fixture@example.test' })
    scope.stop()
  })
  it('requires explicit sign-in after signup when a session was not retained', async () => {
    const { state, onSuccess, scope } = setup({ creating: true, redirect: '/checkout' })
    auth.signUp.mockResolvedValue(null)
    await state.submit(); await state.submit()
    expect(auth.signUp).toHaveBeenCalledOnce()
    expect(auth.signIn).not.toHaveBeenCalled()
    expect(state.form.password).toBe('')
    state.switchMode(false)
    state.form.password = 'fixture-password-123'
    auth.signIn.mockResolvedValue({ id: 'fixture' })
    await state.submit()
    expect(auth.signIn).toHaveBeenCalledOnce()
    expect(onSuccess).toHaveBeenCalledOnce()
    scope.stop()
  })
  it('validates confirmation and allows correcting review details before any write', async () => {
    const { state, scope } = setup({ creating: true })
    state.form.confirmPassword = 'different'
    await state.submit(); expect(state.message.value).toContain('do not match')
    state.form.confirmPassword = state.form.password
    await state.submit(); state.edit(); expect(state.review.value).toBe(false)
    expect(auth.signUp).not.toHaveBeenCalled(); scope.stop()
  })
  it('prevents duplicate signup after a created account has no retained session', async () => {
    const { state, onSuccess, scope } = setup({ creating: true })
    auth.signUp.mockResolvedValue(null)
    await state.submit(); await state.submit(); await state.submit()
    expect(auth.signUp).toHaveBeenCalledTimes(1)
    expect(state.accountCreated.value).toBe(true)
    expect(state.message.value).toContain('please do not create the account again')
    expect(onSuccess).not.toHaveBeenCalled(); scope.stop()
  })
  it('normalizes sign-in, blocks duplicate requests and does not redirect a departed page', async () => {
    const { state, scope, onSuccess } = setup({ redirect: '/checkout' })
    let finish
    auth.signIn.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    const pending = state.submit(); await state.submit()
    expect(auth.signIn).toHaveBeenCalledTimes(1)
    expect(auth.signIn.mock.calls[0][0].email).toBe('fixture@example.test')
    scope.stop(); finish({ id: 'customer-fixture' }); await pending
    expect(onSuccess).not.toHaveBeenCalled(); expect(state.form.password).toBe('')
  })
  it('uses customer-safe failure messages without server internals', async () => {
    const { state, scope } = setup()
    auth.signIn.mockRejectedValue(Object.assign(new Error('private database error'), { status: 401 }))
    await state.submit(); expect(state.message.value).toContain('email or password')
    expect(state.message.value).not.toContain('database')
    expect(accountEntryError({ status: 429 })).toContain('Too many attempts')
    expect(validateSignInForm({ email: 'not-email', password: 'fixture' })).toContain('valid email')
    expect(validateCreateAccountForm({ name: 'Person', email: 'fixture@example.test', password: 'a'.repeat(129) })).toContain('shorter')
    scope.stop()
  })
})

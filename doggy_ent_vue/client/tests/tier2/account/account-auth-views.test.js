import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import AccountSignInView from '../../../src/domains/account/views/AccountSignInView.vue'
import AccountCreateView from '../../../src/domains/account/views/AccountCreateView.vue'
import CheckoutAuthModal from '../../../src/domains/checkout/Checkout/CheckoutAuthModal.vue'
import AccountForgotPasswordView from '../../../src/domains/account/views/AccountForgotPasswordView.vue'
import AccountResetPasswordView from '../../../src/domains/account/views/AccountResetPasswordView.vue'
import AccountVerifyEmailView from '../../../src/domains/account/views/AccountVerifyEmailView.vue'
import AccountTextField from '../../../src/domains/account/components/AccountTextField.vue'
import AccountPasswordField from '../../../src/domains/account/components/AccountPasswordField.vue'
import AccountPasswordGuidance from '../../../src/domains/account/components/AccountPasswordGuidance.vue'
import AccountFormErrors from '../../../src/domains/account/components/AccountFormErrors.vue'
import AccountNav from '../../../src/domains/account/components/AccountNav.vue'
import AccountPetsView from '../../../src/domains/account/views/AccountPetsView.vue'
import { ACCOUNT_NAV_ITEMS } from '../../../src/domains/account/constants/account.constants.js'
import { ACCOUNT_NAV_GROUPS } from '../../../src/domains/account/constants/account.constants.js'
import AccountShell from '../../../src/domains/account/components/AccountShell.vue'
import ProductCard from '../../../src/domains/products/ProductCard/ProductCard.vue'
async function render(component, path, props = {}) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }] })
  await router.push(path)
  const context = {}
  const page = await renderToString(createSSRApp(component, props).use(router), context)
  return page + (context.teleports?.body || '')
}
describe('shared, centered customer auth presentation', () => {
  it.each(['complete', 'not-completed'])('ignores Apple status %s without an initiated return', async status => {
    const html = await render(AccountSignInView, '/account/sign-in?apple=' + status)
    expect(html).not.toContain('Checking your sign-in')
    expect(html).not.toContain('Apple sign-in')
    expect(html).toContain('signin-email')
  })
  it.each([[AccountSignInView, '/account/sign-in'], [AccountCreateView, '/account/create'], [AccountForgotPasswordView, '/account/forgot-password'], [AccountResetPasswordView, '/account/reset-password']])('uses one centered card and the shared storefront shell', async (component, path) => {
    const html = await render(component, path)
    expect(html).toContain('account-auth-stage'); expect(html).toContain('account-auth-card')
    expect(html).toContain('Chase &amp; Evie'); expect(html).not.toContain('account-sidebar')
    expect(html).not.toContain('lg:grid-cols-')
  })
  it('retains checkout on all authentication entry links', async () => {
    const html = await render(AccountSignInView, '/account/sign-in?redirect=/checkout')
    expect(html).toContain('Back to checkout'); expect(html).toContain('Continue as a guest')
    expect(html).toContain('/account/create?redirect=/checkout')
    expect(html).toContain('/account/forgot-password?redirect=/checkout')
    expect(html).toContain('autocomplete="username"'); expect(html).toContain('autocomplete="current-password"')
  })
  it.each([
    ['create', AccountCreateView, '/account/create', 'Make yourself at home', ['create-first-name', 'create-middle-name', 'create-last-name', 'create-email', 'create-confirm-email', 'create-password', 'create-confirm-password']],
    ['sign-in', AccountSignInView, '/account/sign-in', 'Welcome back', ['signin-email', 'signin-password']],
  ])('renders the exact same %s input controls in the page and checkout popup', async (mode, view, path, title, ids) => {
    const page = await render(view, path + '?redirect=/checkout')
    const popup = await render(CheckoutAuthModal, '/checkout', { mode })
    const fields = html => ids.map(id => html.match(new RegExp('<input[^>]*id="' + id + '"[^>]*>'))?.[0])
    expect(fields(page).every(Boolean)).toBe(true)
    expect(fields(popup)).toEqual(fields(page))
    expect(popup).toContain(title)
    expect(popup).toContain('role="dialog"')
    expect(popup).toContain('Close dialog')
    expect(popup).toContain('Continue as a guest')
    expect(popup).not.toContain('account-auth-card')
    expect(popup).toContain(mode === 'create' ? 'At least 8 characters' : '/account/forgot-password?redirect=/checkout')
    const standaloneLink = mode === 'create' ? '/privacy' : '/account/forgot-password?redirect=/checkout'
    expect(popup).toMatch(new RegExp('<a[^>]*(?=[^>]*target="_blank")(?=[^>]*href="' + standaloneLink.replace('?', '\\?') + '")[^>]*>'))
  })
  it('does not render reset proofs or ask customers to paste them', async () => {
    const html = await render(AccountResetPasswordView, '/account/reset-password?token=synthetic-reset-proof')
    expect(html).not.toContain('synthetic-reset-proof'); expect(html).not.toContain('Reset token')
    expect(html).toContain('Confirm new password')
    const invalid = await render(AccountResetPasswordView, '/account/reset-password?error=invalid_token')
    expect(invalid).toContain('Request a new link'); expect(invalid).not.toContain('Save new password')
  })
  it('uses the private branded reset fragment and keeps the permitted checkout return', async () => {
    const proof = 'synthetic-branded-reset'
    const path = '/account/reset-password?redirect=/checkout'
    const html = await render(AccountResetPasswordView, path + '#token=' + proof)
    expect(html).toContain('Confirm new password')
    expect(html).toContain('/account/sign-in?redirect=/checkout')
    expect(html).not.toContain(proof)
    const ambiguous = await render(AccountResetPasswordView, path + '&token=legacy#token=one&token=two')
    expect(ambiguous).toContain('Request a new link')
    expect(ambiguous).not.toContain('Save new password')
  })
  it('keeps signup short with confirmation and no hidden marketing/pet collection', async () => {
    const html = await render(AccountCreateView, '/account/create')
    expect(html).toContain('Review your details'); expect(html).toContain('Confirm password')
    expect(html).not.toContain('type="checkbox"'); expect(html).not.toContain('Pet nickname')
    expect(html).toContain('does not sign you up for marketing')
    expect(html).toContain('First name'); expect(html).toContain('Middle name'); expect(html).toContain('Last name')
    expect(html).toContain('autocomplete="given-name"'); expect(html).toContain('autocomplete="additional-name"'); expect(html).toContain('autocomplete="family-name"')
    expect(html).toContain('Confirm email address'); expect(html).toContain('placeholder="you@example.com"')
    expect(html).toContain('At least 8 characters'); expect(html).not.toContain('128 characters')
    expect(html).toContain('aria-label="Password requirements"'); expect(html).toContain('novalidate')
    expect(html).not.toContain('Full name')
  })
  it('does not expose email verification proof or offer activation before explicit confirmation', async () => {
    const proof = 'test.fixtures.not-a-real-proof'
    const html = await render(AccountVerifyEmailView, '/account/verify-email#token=' + proof)
    expect(html).not.toContain(proof)
    expect(html).toContain('Verify my email')
    expect(html).not.toContain('Start shopping')
    const resend = await render(AccountVerifyEmailView, '/account/verify-email')
    expect(resend).toContain('Send another link')
    const invalid = await render(AccountVerifyEmailView, '/account/verify-email#token=invalid-proof')
    expect(invalid).toContain('This link is invalid or expired')
    expect(invalid).not.toContain('Verify my email')
    expect(invalid).not.toContain('invalid-proof')
  })
  it('associates explicit errors with inputs, not just color or disappearing placeholders', async () => {
    const html = await render(AccountTextField, '/', { id: 'fixture-email', label: 'Email address', type: 'email', hint: 'Use your sign-in email.', error: 'Enter a valid email address.', placeholder: 'you@example.com' })
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('data-state="invalid"')
    expect(html).toContain('aria-describedby="fixture-email-hint fixture-email-error"')
    expect(html).toContain('id="fixture-email-error"'); expect(html).toContain('Enter a valid email address.')
    const password = await render(AccountPasswordField, '/', { id: 'fixture-password', error: 'Use at least 8 characters.', hint: 'Paste is supported.' })
    expect(password).toContain('aria-describedby="fixture-password-hint fixture-password-error"')
    expect(password).toContain('aria-invalid="true"'); expect(password).toContain('Show password')
    const valid = await render(AccountTextField, '/', { id: 'fixture-email', label: 'Email address', valid: true })
    expect(valid).toContain('data-state="valid"'); expect(valid).not.toContain('aria-invalid="true"')
    const rejected = await render(AccountTextField, '/', { id: 'fixture-email', label: 'Email address', valid: true, invalid: true })
    expect(rejected).toContain('data-state="invalid"')
  })
  it('provides a focusable linked summary and truthful password requirements', async () => {
    const html = await render(AccountFormErrors, '/', { message: 'Check details', errors: { email: 'Enter a valid email.' }, fields: { email: 'fixture-email' } })
    expect(html).toContain('tabindex="-1"'); expect(html).toContain('role="alert"')
    expect(html).toContain('href="#fixture-email"')
    const guidance = await render(AccountPasswordGuidance, '/', { password: 'synthetic fixture', confirmation: 'synthetic fixture' })
    expect(guidance.match(/Met: /g)).toHaveLength(2)
    expect(guidance).not.toContain('synthetic fixture'); expect(guidance).not.toContain('Strong')
  })
  it('keeps all account tabs and gives Pets its own active navigation destination', async () => {
    expect(ACCOUNT_NAV_ITEMS.map(x => x.label)).toEqual(['Overview', 'Orders', 'Profile', 'Pets', 'Addresses', 'Order help', 'Rewards', 'Wishlist'])
    const html = await render(AccountNav, '/account/pets')
    expect(html).toContain('href="/account/pets"'); expect(html).toContain('aria-current="page"')
    const pets = await render(AccountPetsView, '/account/pets')
    expect(pets).toContain('Your pack'); expect(pets).toContain('Add a pet')
  })
  it('groups all destinations once and labels only Rewards as coming later', async () => {
    const items = ACCOUNT_NAV_GROUPS.flatMap(group => group.items)
    expect(items).toHaveLength(ACCOUNT_NAV_ITEMS.length)
    expect(new Set(items.map(item => item.to)).size).toBe(items.length)
    expect(ACCOUNT_NAV_GROUPS.map(group => group.label)).toEqual(['Shopping', 'Your details', 'Support', 'Coming later'])
    expect(items.filter(item => item.future).map(item => item.label)).toEqual(['Rewards'])
    const html = await render(AccountNav, '/account/wishlist')
    expect(html).toContain('aria-label="Shopping"'); expect(html).toContain('aria-current="page"')
  })
  it.each(['/account', '/account/profile', '/account/orders', '/account/addresses', '/account/pets', '/account/wishlist', '/account/help', '/account/rewards'])('shares the monogram workspace on %s', async path => {
    const html = await render(AccountShell, path)
    expect(html).toContain('account-content account-pattern')
  })
  it('places the card heart in a separate absolute overlay without conflicting relative positioning', async () => {
    const props = {
      product: { id: 'c000000000000000000000000', name: 'Fixture treat', status: 'ACTIVE' },
      formatPrice: value => `$${value}`, getDisplayTags: () => [], getProductVariants: () => [],
      getSelectedCardSize: () => '', selectCardSize: () => {}, getSelectedCardPrice: () => 12,
      getSelectedCardVariant: () => null, getSelectedStockLabel: () => 'In stock', isPurchasable: () => false,
    }
    const html = await render(ProductCard, '/', props)
    expect(html).toMatch(/data-wishlist-overlay class="absolute right-3 top-3 z-10"[^>]*><div class="relative"/)
    expect(html).toContain('Sign in to save this treat')
    for (const mode of ['editable', 'browseOnly']) {
      expect(await render(ProductCard, '/', { ...props, [mode]: true })).not.toContain('data-wishlist-overlay')
    }
  })
})

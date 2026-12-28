import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import AccountEntry from '../../../src/domains/account/components/AccountEntry.vue'
import { POLICY_PAGES } from '../../../src/domains/policies/content/policyPages.js'

const google = vi.hoisted(() => ({ visible: false, apple: false }))
vi.mock('../../../src/domains/account/composables/useAccountEntry.js', async (importOriginal) => {
  const actual = await importOriginal()
  const { ref } = await import('vue')
  return {
    ...actual,
    useAccountEntry(options) {
      return { ...actual.useAccountEntry(options), googleAvailable: ref(google.visible), appleAvailable: ref(google.apple) }
    },
  }
})

async function render(inDialog) {
  const paths = ['/privacy', '/', '/account/sign-in', '/account/create', '/account/forgot-password']
  const router = createRouter({ history: createMemoryHistory(), routes: paths.map(path => ({ path, component: { render: () => null } })) })
  await router.push('/account/sign-in')
  const context = {}
  const html = await renderToString(createSSRApp(AccountEntry, { inDialog }).use(router), context)
  return html + (context.teleports?.body ?? '')
}

describe('Google sign-in disclosure in the shared account entry', () => {
  it.each([false, true])('links to the Google privacy section without leaving the form (dialog=%s)', async inDialog => {
    google.visible = true
    const html = await render(inDialog)
    expect(POLICY_PAGES.privacy.sections.some(section => section.id === 'google-sign-in')).toBe(true)
    expect(html).toContain('alt="Sign in with Google"')
    expect(html).toMatch(/<a [^>]*href="\/privacy#google-sign-in"[^>]*target="_blank"[^>]*rel="noopener"/)
    expect(html).toContain('Google sign-in privacy')
  })
  it.each([false, true])('shows Apple only behind the gate (dialog=%s)', async inDialog => {
    google.apple = false
    expect(await render(inDialog)).not.toContain('Sign in with Apple')
    google.apple = true
    expect(await render(inDialog)).toContain('Sign in with Apple')
    google.apple = false
  })
  it('leaves the Google notice hidden when Google is not available', async () => {
    google.visible = false
    const html = await render(false)
    expect(html).not.toContain('Google sign-in privacy')
    expect(html).not.toContain('alt="Sign in with Google"')
  })
})

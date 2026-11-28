import { readFileSync } from 'node:fs'
import { compileScript, compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Panel from '../../../src/domains/admin/components/AdminCustomerSessionsPanel.vue'

vi.mock('../../../src/domains/admin/components/AdminIcon.vue', () => ({
  default: { render: () => Vue.h('span') },
}))

const path = '/api/admin/customers/customer-1/sessions'
const list = [{ createdAt: '2026-11-28T00:00:00Z', expiresAt: '2026-12-01T00:00:00Z', browser: null }]
const response = result => new Response(JSON.stringify({ success: true, result }), {
  headers: { 'Content-Type': 'application/json' },
})
const fetchApi = vi.fn()
const confirm = vi.fn()
let app
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('fetch', fetchApi)
  vi.stubGlobal('window', { confirm })
})
afterEach(() => {
  app?.unmount()
  app = null
  vi.unstubAllGlobals()
})

function mount() {
  const filename = Panel.__file
  const { descriptor } = parse(readFileSync(filename, 'utf8'))
  const script = compileScript(descriptor, { id: 'sessions' })
  const compiled = compileTemplate({
    source: descriptor.template.content, filename, id: 'sessions',
    compilerOptions: { bindingMetadata: script.bindings },
  })
  expect(compiled.errors).toEqual([])
  const code = compiled.code.replace(/import \{([^}]+)\} from "vue"/g, (_, imports) =>
    `const {${imports.replace(/ as /g, ': ')}} = Vue`).replace('export function render', 'return function render')
  const node = (tag, text = '') => ({ tag, text, children: [], props: {} })
  function insert(el, parent, anchor) {
    const index = anchor ? parent.children.indexOf(anchor) : parent.children.length
    parent.children.splice(index, 0, el)
    el.parent = parent
  }
  const renderer = Vue.createRenderer({
    createElement: node, createText: text => node('text', text), createComment: () => node('comment'),
    setText: (el, text) => { el.text = text },
    setElementText: (el, text) => { el.text = text; el.children = [] },
    insert, remove: el => el.parent.children.splice(el.parent.children.indexOf(el), 1),
    parentNode: el => el.parent, nextSibling: el => el.parent?.children[el.parent.children.indexOf(el) + 1],
    patchProp: (el, key, _old, value) => { el.props[key] = value },
    insertStaticContent: (text, parent, anchor) => {
      const el = node('static', text); insert(el, parent, anchor); return [el, el]
    },
  })
  const root = node('root')
  app = renderer.createApp({ ...Panel, render: new Function('Vue', code)(Vue) }, { customerId: 'customer-1' })
  app.provide(Vue.ssrContextKey, { modules: new Set() })
  app.mount(root)
  const text = el => el.text + el.children.map(text).join('')
  const find = (el, matches) => matches(el) ? el : el.children.map(child => find(child, matches)).find(Boolean)
  return { text: () => text(root), button: label => find(root, el => el.tag === 'button' && text(el).includes(label)) }
}

it('shows dates and an unknown-browser fallback, requires confirmation, and refreshes after sign-out', async () => {
  let resolveRead
  fetchApi.mockReturnValueOnce(new Promise(resolve => { resolveRead = resolve }))
  const view = mount()
  await Vue.nextTick()
  expect(view.text()).toContain('Loading sessions')
  resolveRead(response(list))
  await vi.waitFor(() => expect(view.text()).toContain('Unknown browser'))
  expect(view.text()).toContain('Signed in')
  expect(view.text()).toContain('Expires')
  expect(fetchApi).toHaveBeenCalledWith(expect.stringContaining(path), { credentials: 'include' })
  const signOut = view.button('Sign out all sessions')

  confirm.mockReturnValueOnce(false).mockReturnValueOnce(true)
  await signOut.props.onClick()
  expect(fetchApi).toHaveBeenCalledTimes(1)

  fetchApi.mockResolvedValueOnce(response({ revokedCount: 1 })).mockResolvedValueOnce(response([]))
  const revoking = signOut.props.onClick()
  await signOut.props.onClick()
  await revoking
  expect(confirm).toHaveBeenCalledTimes(2)
  expect(fetchApi).toHaveBeenNthCalledWith(2, expect.stringContaining(path + '/revoke-all'), {
    credentials: 'include', method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"confirm":true}',
  })
  expect(fetchApi).toHaveBeenCalledTimes(3)
  expect(view.text()).toContain('Customer signed out of all sessions.')
  expect(view.text()).toContain('No active sessions.')
  expect(signOut.props['aria-disabled']).toBe(true)
})

it('does not present failed or malformed reads as an empty list, and allows a retry', async () => {
  fetchApi.mockResolvedValueOnce(response(null)).mockResolvedValueOnce(response(list))
  const view = mount()
  await vi.waitFor(() => expect(view.text()).toContain('Unable to load active sessions.'))
  expect(view.text()).not.toContain('No active sessions.')
  await view.button('Refresh sessions').props.onClick()
  expect(view.text()).toContain('Unknown browser')
})

it('keeps a successful write distinct from a failed refresh and prevents a duplicate write', async () => {
  fetchApi.mockResolvedValueOnce(response(list)).mockResolvedValueOnce(response({ revokedCount: 1 }))
    .mockRejectedValueOnce(new Error('fixture offline'))
  confirm.mockReturnValue(true)
  const view = mount()
  await vi.waitFor(() => expect(view.text()).toContain('Unknown browser'))
  const signOut = view.button('Sign out all sessions')
  await signOut.props.onClick()
  expect(view.text()).toContain('Customer signed out of all sessions.')
  expect(view.text()).toContain('Unable to refresh active sessions after sign-out.')
  expect(signOut.props['aria-disabled']).toBe(true)
})

it('does not claim success on a failed or malformed revocation response', async () => {
  fetchApi.mockResolvedValueOnce(response(list)).mockResolvedValueOnce(response({}))
  confirm.mockReturnValue(true)
  const view = mount()
  await vi.waitFor(() => expect(view.text()).toContain('Unknown browser'))
  await view.button('Sign out all sessions').props.onClick()
  expect(view.text()).toContain('Unable to confirm sign-out.')
  expect(view.text()).not.toContain('Customer signed out of all sessions.')
})

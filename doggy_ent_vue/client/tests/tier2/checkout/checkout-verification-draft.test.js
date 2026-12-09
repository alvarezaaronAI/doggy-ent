import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  applyCheckoutVerificationDetails,
  checkoutVerificationCallback,
  pruneCheckoutVerificationDraft,
  rememberCheckoutVerificationDraft,
  prepareCheckoutVerificationDraft,
  takeCheckoutVerificationDraft,
} from '../../../src/domains/checkout/utils/checkoutVerificationDraft.js'

function storage() {
  const entries = new Map()
  return {
    entries,
    getItem: k => entries.get(k) ?? null,
    setItem: (k, v) => entries.set(k, v),
    removeItem: k => entries.delete(k),
  }
}
const email = 'draft@example.test'
const profile = { email, emailVerified: true }
const cart = [{ productId: 'fixture-product', size: '6 oz', quantity: 2 }]
const customer = { firstName: 'Test', address1: '17 Fixture Way', phone: '5550100200',
  deliveryNotes: 'door code', password: 'never saved', card: 'never saved', marketingOptIn: true, saveInfo: true }
const prepare = now => prepareCheckoutVerificationDraft({ email, cart, customer, method: 'priority' }, now)
const create = async now => {
  const draft = await prepare(now)
  return draft?.save() ? draft.key : ''
}

beforeEach(() => {
  vi.stubGlobal('localStorage', storage())
  vi.stubGlobal('sessionStorage', storage())
})
afterEach(() => vi.unstubAllGlobals())

describe('checkout verification draft', () => {
  it('does not write to browser storage when merely preparing a checkout callback', async () => {
    const draft = await prepare()
    expect(draft?.key).toMatch(/^[a-f0-9]{64}$/)
    expect(localStorage.entries.size).toBe(0)
  })

  it('restores only to the verified matching browser tab and consumes the draft', async () => {
    const key = await create()
    expect(checkoutVerificationCallback(key)).toBe('/checkout#draft=' + key)
    const stored = [...localStorage.entries.values()].join('')
    for (const value of [key, email, customer.address1, customer.phone, customer.deliveryNotes]) expect(stored).not.toContain(value)
    expect(await takeCheckoutVerificationDraft(profile, cart)).toBeNull()
    vi.stubGlobal('sessionStorage', storage())
    rememberCheckoutVerificationDraft(key)
    expect(await takeCheckoutVerificationDraft({ ...profile, emailVerified: false }, cart)).toBeNull()
    expect(await takeCheckoutVerificationDraft({ ...profile, email: 'other@example.test' }, cart)).toBeNull()
    expect(await takeCheckoutVerificationDraft(profile, [{ ...cart[0], quantity: 5 }])).toBeNull()
    expect(await takeCheckoutVerificationDraft(profile, cart)).toEqual({
      customer: { firstName: 'Test', address1: customer.address1, phone: customer.phone }, method: 'priority',
    })
    expect(await takeCheckoutVerificationDraft(profile, cart)).toBeNull()
    expect(localStorage.entries.size).toBe(0)
    expect(sessionStorage.entries.size).toBe(0)
  })

  it('rejects expired drafts and purges a matching expired record', async () => {
    rememberCheckoutVerificationDraft(await create(1_000))
    expect(await takeCheckoutVerificationDraft(profile, cart, 1_801_000)).toBeNull()
    expect(localStorage.entries.size).toBe(0)
  })

  it('purges an abandoned draft on checkout access without an email link', async () => {
    await create(1_000)
    pruneCheckoutVerificationDraft(1_800_999)
    expect(localStorage.entries.size).toBe(1)
    pruneCheckoutVerificationDraft(1_801_000)
    expect(localStorage.entries.size).toBe(0)
  })

  it('never mixes an edited street with a previously saved apartment, city or ZIP', () => {
    const initial = { address1: '', address2: '', zip: '', city: '', country: 'US', phone: '' }
    const current = { ...initial, address1: 'A different street' }
    const saved = { address1: '17 Fixture Way', address2: 'Unit 1', zip: '00000', city: 'Old City', country: 'US', phone: '5550100200' }
    expect(applyCheckoutVerificationDetails(current, initial, saved)).toBe(false)
    expect(current).toEqual({ ...initial, address1: 'A different street', phone: saved.phone })
    const unchanged = { ...initial }
    expect(applyCheckoutVerificationDetails(unchanged, initial, saved)).toBe(true)
    expect(unchanged).toEqual(saved)
  })

  it('rejects a draft with modified ciphertext and leaves guest checkout available without storage', async () => {
    rememberCheckoutVerificationDraft(await create())
    const [id, raw] = [...localStorage.entries][0]
    const record = JSON.parse(raw)
    record.sealed = 'A' + record.sealed.slice(1, -12)
    localStorage.setItem(id, JSON.stringify(record))
    expect(await takeCheckoutVerificationDraft(profile, cart)).toBeNull()
    vi.stubGlobal('localStorage', { setItem() { throw new Error('storage unavailable') } })
    expect(await create()).toBe('')
    expect(checkoutVerificationCallback('https://example.test')).toBe('/checkout')
  })

  it('keeps the Google draft separate and only restores it to the matching signed-in shopper', async () => {
    const verificationKey = await create()
    const google = await prepareCheckoutVerificationDraft({ email, cart, customer, method: 'standard', google: true })
    expect(google.save()).toBe(true)
    expect(localStorage.entries.size).toBe(1)
    expect([...sessionStorage.entries.values()].join('')).not.toContain(customer.address1)
    expect(await takeCheckoutVerificationDraft({ email: 'other@example.test', emailVerified: true }, cart, Date.now(), { google: true })).toBeNull()
    expect(await takeCheckoutVerificationDraft(profile, cart, Date.now(), { google: true })).toMatchObject({ method: 'standard' })
    rememberCheckoutVerificationDraft(verificationKey)
    expect(await takeCheckoutVerificationDraft(profile, cart)).toMatchObject({ method: 'priority' })
  })

  it('restores a cancelled Google checkout only for an explicit guest return with the same bag', async () => {
    const google = await prepareCheckoutVerificationDraft({ email: '', cart, customer, google: true })
    expect(google.save()).toBe(true)
    expect(await takeCheckoutVerificationDraft(null, cart, Date.now(), { google: true })).toBeNull()
    expect(await takeCheckoutVerificationDraft(null, [], Date.now(), { google: true, guest: true })).toBeNull()
    expect(await takeCheckoutVerificationDraft(null, cart, Date.now(), { google: true, guest: true })).toMatchObject({ customer: { address1: customer.address1 } })
    expect(sessionStorage.entries.size).toBe(0)
  })
})

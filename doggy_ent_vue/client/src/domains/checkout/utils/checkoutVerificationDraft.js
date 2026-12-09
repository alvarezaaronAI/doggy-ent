import { cartFingerprint } from './checkoutRecovery.js'

const draftStorage = 'doggy-ent-checkout-verification-draft:v1'
const handoffStorage = 'doggy-ent-checkout-verification-handoff:v1'
const googleDraftStorage = 'doggy-ent-checkout-google-draft:v1'
const lifetimeMs = 30 * 60 * 1000
const maxRecordSize = 8192
const addressFields = ['address1', 'address2', 'city', 'state', 'zip', 'country']
const contactFields = ['email', 'phone', 'firstName', 'lastName']
const fields = [...contactFields, ...addressFields]
const encoder = new TextEncoder()
const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
const bytes = value => Uint8Array.from(value.match(/../g), byte => parseInt(byte, 16))
const normalizeEmail = value => String(value || '').trim().toLowerCase()
const validKey = value => typeof value === 'string' && /^[\da-f]{64}$/.test(value)
const shippingMethod = value => ['standard', 'priority'].includes(value) ? value : ''
const allowedDetails = customer => Object.fromEntries(fields.filter(key => typeof customer?.[key] === 'string').map(key => [key, customer[key].slice(0, 400)]))
const keyId = async key => hex(await crypto.subtle.digest('SHA-256', key))
const cipherKey = key => crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt', 'decrypt'])

export function checkoutVerificationCallback(key) {
  return validKey(key) ? '/checkout#draft=' + key : '/checkout'
}

export async function prepareCheckoutVerificationDraft({ customer, email, cart, method, google = false }, now = Date.now()) {
  if (!cart.length) return null
  try {
    const key = crypto.getRandomValues(new Uint8Array(32))
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const expires = now + lifetimeMs
    const data = {
      expires, email: normalizeEmail(email), customer: allowedDetails(customer),
      cart: await cartFingerprint(cart), method: shippingMethod(method),
    }
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cipherKey(key), encoder.encode(JSON.stringify(data)))
    const keyValue = hex(key)
    const record = JSON.stringify({
      id: await keyId(key), expires, iv: hex(iv),
      sealed: btoa(String.fromCharCode(...new Uint8Array(ciphertext))),
      ...(google && { key: keyValue }),
    })
    if (record.length > maxRecordSize) return null
    return {
      key: keyValue,
      save() {
        try {
          if (google) sessionStorage.setItem(googleDraftStorage, record)
          else localStorage.setItem(draftStorage, record)
          return true
        } catch { return false }
      },
    }
  } catch { return null }
}

// The email fragment carries the key, not any customer information. Keep it
// in the verifying tab only; checkout still requires the correct session.
export function rememberCheckoutVerificationDraft(key) {
  try {
    if (validKey(key)) sessionStorage.setItem(handoffStorage, key)
    else sessionStorage.removeItem(handoffStorage)
  } catch { /* Navigation can still continue without storage. */ }
}

export function pruneCheckoutVerificationDraft(now = Date.now()) {
  try {
    const raw = localStorage.getItem(draftStorage)
    if (!raw) return
    const expires = JSON.parse(raw)?.expires
    if (Number.isSafeInteger(expires) && expires <= now && localStorage.getItem(draftStorage) === raw) {
      localStorage.removeItem(draftStorage)
    }
  } catch { /* Checkout can continue without browser storage. */ }
}

export function applyCheckoutVerificationDetails(customer, initial, saved) {
  const addressUnchanged = addressFields.every(key => customer[key] === initial[key])
  for (const key of addressUnchanged ? fields : contactFields) {
    if (customer[key] === initial[key] && typeof saved[key] === 'string') customer[key] = saved[key]
  }
  return addressUnchanged
}

export async function takeCheckoutVerificationDraft(profile, cart, now = Date.now(), { google = false, guest = false } = {}) {
  const guestReturn = google && guest && !profile
  if (!guestReturn && (!profile?.emailVerified || !profile?.email)) return null
  try {
    const storage = google ? sessionStorage : localStorage
    const draftKey = google ? googleDraftStorage : draftStorage
    const raw = storage.getItem(draftKey)
    if (!raw || raw.length > maxRecordSize) return null
    const record = JSON.parse(raw)
    const keyValue = google ? record.key : sessionStorage.getItem(handoffStorage)
    if (!validKey(keyValue)) return null
    const key = bytes(keyValue)
    if (record.id !== await keyId(key)) return null
    if (!Number.isSafeInteger(record.expires) || record.expires > now + lifetimeMs
      || !/^[\da-f]{24}$/.test(record.iv) || typeof record.sealed !== 'string') return null
    const clear = () => {
      if (storage.getItem(draftKey) !== raw) return false
      storage.removeItem(draftKey)
      if (!google) sessionStorage.removeItem(handoffStorage)
      return true
    }
    if (record.expires <= now) { clear(); return null }
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(record.iv) },
      await cipherKey(key), Uint8Array.from(atob(record.sealed), char => char.charCodeAt(0)))
    const draft = JSON.parse(new TextDecoder().decode(plaintext))
    if (draft.expires !== record.expires || (!guestReturn && draft.email !== normalizeEmail(profile.email))
      || !cart.length || draft.cart !== await cartFingerprint(cart) || !clear()) return null
    return { customer: allowedDetails(draft.customer), method: shippingMethod(draft.method) }
  } catch { return null }
}

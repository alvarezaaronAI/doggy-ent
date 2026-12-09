export function safeAccountReturn(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || /[\\\s]/.test(value) || value.startsWith('//')) return ''
  try {
    const url = new URL(value, 'https://shop.invalid')
    if (url.origin !== 'https://shop.invalid' || /^\/(?:admin|api)(?:\/|$)/.test(url.pathname)
      || /^\/account\/(?:sign-in|create|forgot-password|reset-password|verify-email)(?:\/|$)/.test(url.pathname)) return ''
    return url.pathname + url.search + url.hash
  } catch { return '' }
}

export function accountRedirectQuery(value) {
  const redirect = safeAccountReturn(value)
  return redirect ? { redirect } : {}
}

const googleReturnKey = 'doggy-ent-google-return:v1'

export function rememberGoogleReturn(target) {
  try { sessionStorage.setItem(googleReturnKey, JSON.stringify({ target, expires: Date.now() + 10 * 60_000 })) }
  catch { /* The OAuth state still carries the return. */ }
}

export function takeGoogleReturn() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(googleReturnKey) || 'null')
    sessionStorage.removeItem(googleReturnKey)
    return saved?.expires > Date.now() ? safeAccountReturn(saved.target) : ''
  } catch { return '' }
}

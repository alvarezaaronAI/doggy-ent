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

const returnKey = provider => 'doggy-ent-' + provider + '-return:v1'

export function rememberProviderReturn(target, provider) {
  try { sessionStorage.setItem(returnKey(provider), JSON.stringify({ target, expires: Date.now() + 10 * 60_000 })) }
  catch { /* Return to the account if session storage is unavailable. */ }
}

export function takeProviderReturn(provider) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(returnKey(provider)) || 'null')
    sessionStorage.removeItem(returnKey(provider))
    return saved?.expires > Date.now() ? safeAccountReturn(saved.target) : ''
  } catch { return '' }
}

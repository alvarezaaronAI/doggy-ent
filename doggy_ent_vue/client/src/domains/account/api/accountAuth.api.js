import {
  fetchApi,
  parseJsonResponse,
} from '@shared/api/http.js'
import {
  customerAuthClient,
} from './authClient.js'

const AUTH_API_URL = '/api/customer-auth'

async function parseAuthResponse(response, fallback) {
  const rejected = response.status === 403 ? response.clone() : null
  try { return await parseJsonResponse(response, fallback) }
  catch (error) {
    error.status = response.status
    if (rejected) {
      const data = await rejected.json().catch(() => null)
      if (data?.code === 'EMAIL_NOT_VERIFIED') error.code = data.code
    }
    throw error
  }
}

export async function fetchCustomerAuthReadiness() {
  return parseAuthResponse(await fetchApi(`${AUTH_API_URL}/readiness`), 'Unable to check account recovery.')
}

export async function startCustomerApple(link = false) {
  const response = await fetchApi(AUTH_API_URL + (link ? '/apple/link' : '/apple/sign-in'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
  })
  const result = await parseAuthResponse(response, 'Unable to connect to Apple.')
  const url = new URL(result?.url)
  if (url.origin !== 'https://appleid.apple.com' || url.pathname !== '/auth/authorize'
    || url.username || url.password || url.hash || !url.searchParams.get('state')
    || url.searchParams.get('redirect_uri') !== window.location.origin + AUTH_API_URL + '/callback/apple') {
    throw new Error('Unable to connect to Apple.')
  }
  return url.href
}

export async function startCustomerGoogleSignIn(callbackURL) {
  const response = await fetchApi(`${AUTH_API_URL}/sign-in/social`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider: 'google', disableRedirect: true, callbackURL }),
  })
  const result = await parseAuthResponse(response, 'Unable to connect to Google.')
  const url = new URL(result?.url)
  if (url.origin !== 'https://accounts.google.com' || url.pathname !== '/o/oauth2/v2/auth'
    || url.username || url.password || url.hash) throw new Error('Unable to connect to Google.')
  return url.href
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

export function useBetterAuthSession() {
  return customerAuthClient.useSession()
}

export async function fetchCustomerSession() {
  return parseAuthResponse(
    await fetchApi(`${AUTH_API_URL}/get-session`),
    'Unable to load account session.',
  )
}

export async function signInCustomer({
  email,
  password,
}) {
  return parseAuthResponse(
    await fetchApi(`${AUTH_API_URL}/sign-in/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: normalizeEmail(email),
        password,
      }),
    }),
    'Unable to sign in.',
  )
}

export async function signUpCustomer({
  name,
  email,
  password,
  callbackURL,
}) {
  return parseAuthResponse(
    await fetchApi(`${AUTH_API_URL}/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: String(name || '').trim(),
        email: normalizeEmail(email),
        password,
        callbackURL,
      }),
    }),
    'Unable to create account.',
  )
}

export async function signOutCustomer() {
  return parseAuthResponse(
    await fetchApi(`${AUTH_API_URL}/sign-out`, {
      method: 'POST',
    }),
    'Unable to sign out.',
  )
}

export async function requestCustomerPasswordReset({
  email,
  redirectTo,
}) {
  return parseAuthResponse(
    await fetchApi(`${AUTH_API_URL}/request-password-reset`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: normalizeEmail(email),
        redirectTo,
      }),
    }),
    'Unable to request password reset.',
  )
}

export async function resetCustomerPassword({
  token,
  password,
}) {
  return parseAuthResponse(
    await fetchApi(`${AUTH_API_URL}/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token,
        newPassword: password,
      }),
    }),
    'Unable to reset password.',
  )
}

export async function sendCustomerVerificationEmail({
  email,
  callbackURL,
}) {
  return parseAuthResponse(
    await fetchApi(`${AUTH_API_URL}/send-verification-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: normalizeEmail(email),
        callbackURL,
      }),
    }),
    'Unable to queue verification email.',
  )
}

export async function confirmCustomerEmail(token) {
  return parseAuthResponse(await fetchApi(`${AUTH_API_URL}/confirm-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  }), 'Unable to verify the email address.')
}

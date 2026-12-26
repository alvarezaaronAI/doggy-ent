import { getTrustedAuthOrigins } from '../../../config/env.js'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const issuer = 'https://appleid.apple.com'
const keys = createRemoteJWKSet(new URL(issuer + '/auth/keys'))

export const appleShop = 'https://chaseandevie.com'
export const appleInternal = 'x-shop-internal-apple'
export const appleRedirect = appleShop + '/api/customer-auth/callback/apple'

export function getAppleConfig(env = process.env, origins = getTrustedAuthOrigins()) {
  const clientId = env.APPLE_SERVICES_ID?.trim()
  const clientSecret = env.APPLE_CLIENT_SECRET?.trim()
  if (env.CUSTOMER_APPLE_ENABLED !== 'true' || !origins.includes(appleShop)
    || !clientId || !clientSecret || env.NODE_ENV !== 'production') return null
  return {
    clientId, clientSecret, redirectURI: appleRedirect, disableSignUp: true,
    disableImplicitSignUp: true, disableDefaultScope: true, scope: ['email'],
    async getUserInfo(tokens) {
      // Accept only the signed identity from the server's code exchange.
      try {
        const { payload } = await jwtVerify(tokens.idToken, keys, {
          issuer, audience: clientId, algorithms: ['RS256'], maxTokenAge: '10m',
          requiredClaims: ['exp', 'sub', 'email', 'email_verified'],
        })
        if (typeof payload.email !== 'string' || ![true, 'true'].includes(payload.email_verified)) return null
        return { user: { email: payload.email, emailVerified: true, name: '' }, data: payload }
      } catch { return null }
    },
  }
}

export function eligibleForApple(user) {
  return user?.role === 'CUSTOMER' && user.status === 'ACTIVE' && user.emailVerified === true
}

export function recentAppleSession(session, now = Date.now()) {
  const age = now - new Date(session?.session?.createdAt).getTime()
  return eligibleForApple(session?.user) && age >= 0 && age < 5 * 60_000
}

// Never infer ownership from an Apple email. Better Auth checks the original
// linking session; we also require the active shop identity and explicit binding.
export async function validateAppleIdentity(findAppleOwner, user, source) {
  const denied = { error: 'apple_account_unavailable' }
  const profile = source.oauth.profile
  if (!['link-account', 'sign-in'].includes(source.action) || !user.id
    || ![true, 'true'].includes(profile?.email_verified)
    || typeof profile.sub !== 'string' || !profile.sub.trim() || !user.email) return denied
  const owner = await findAppleOwner(user.id)
  if (!eligibleForApple(owner) || owner.email.toLowerCase() !== user.email.toLowerCase()) return denied
  if (source.action === 'link-account') return owner.accounts.length ? denied : undefined
  if (!owner.accounts.some(account => account.accountId === profile.sub)) return denied
}

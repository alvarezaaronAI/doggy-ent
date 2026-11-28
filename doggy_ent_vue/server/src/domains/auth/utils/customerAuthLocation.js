import { createAuthMiddleware } from 'better-auth/api'
import { createRemoteJWKSet, decodeJwt, jwtVerify } from 'jose'

const issuerRoot = 'https://oidc.vercel.com'
const regionNames = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' })
export const CUSTOMER_AUTH_RATE_IP_HEADER = 'x-shop-verified-auth-ip'
export const CUSTOMER_AUTH_COUNTRY_HEADER = 'x-shop-verified-auth-country'

function parseIdentity(value) {
  try {
    const { teamSlug, teamId, projectName, projectId } = JSON.parse(value)
    if (![teamSlug, teamId, projectName, projectId].every(part => typeof part === 'string'
      && /^[\w-]{1,128}$/.test(part))) return null
    return { teamSlug, teamId, projectName, projectId }
  } catch {
    return null
  }
}

export function createCustomerAuthGatewayVerifier(identitySetting, makeKeySet = url => createRemoteJWKSet(url, { timeoutDuration: 750 })) {
  const identity = parseIdentity(identitySetting)
  if (!identity) return async () => false
  const { teamSlug, teamId, projectName, projectId } = identity
  const audience = `https://vercel.com/${teamSlug}`
  const subject = `owner:${teamSlug}:project:${projectName}:environment:production`
  const issuers = new Map([issuerRoot, `${issuerRoot}/${teamSlug}`].map(issuer =>
    [issuer, makeKeySet(new URL(`${issuer}/.well-known/jwks`))]
  ))
  const matchesProject = claims => claims.owner_id === teamId
    && claims.project_id === projectId && claims.environment === 'production'

  return async function verifyGateway(proof) {
    if (typeof proof !== 'string' || !/^[\w.-]{20,4096}$/.test(proof)) return false
    try {
      // Unverified fields may only select a fixed issuer. The signature and all claims are checked below.
      const preliminary = decodeJwt(proof)
      const keys = issuers.get(preliminary.iss)
      if (!keys || preliminary.sub !== subject || !matchesProject(preliminary)) return false
      const { payload } = await jwtVerify(proof, keys, {
        issuer: preliminary.iss, audience, subject, algorithms: ['RS256'], requiredClaims: ['exp', 'iat'],
        maxTokenAge: '1h', clockTolerance: '5s',
      })
      return matchesProject(payload)
    } catch {
      // Missing, invalid or temporarily unverifiable metadata never blocks account access.
      return false
    }
  }
}

export function customerAuthLocation() {
  return {
    id: 'customer-auth-location',
    hooks: {
      before: [{
        matcher: ctx => ctx.request?.method === 'POST'
          && (ctx.path === '/sign-in/email' || ctx.path === '/sign-up/email'),
        handler: createAuthMiddleware(async ctx => {
          // Runs after Dash's own hint collection. Only keep verified country; do not add IP or city.
          const countryCode = ctx.request.headers.get(CUSTOMER_AUTH_COUNTRY_HEADER)
          const country = countryCode !== 'XX' && countryCode !== 'ZZ' && /^[A-Z]{2}$/.test(countryCode ?? '')
            ? regionNames.of(countryCode) : undefined
          ctx.context.location = country ? { countryCode, country } : undefined
        }),
      }],
    },
  }
}

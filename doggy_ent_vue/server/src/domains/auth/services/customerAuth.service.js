import { betterAuth } from 'better-auth'
import {
  APIError,
  createAuthMiddleware,
} from 'better-auth/api'
import {
  dash,
} from '@better-auth/infra'
import {
  prismaAdapter,
} from 'better-auth/adapters/prisma'
import {
  fromNodeHeaders,
} from 'better-auth/node'

import { prisma } from '../../../db/prisma.js'
import {
  AUTH_ROLES,
  ACCOUNT_STATUS,
} from '../constants/authRoles.constants.js'
import {
  buildAccountCreatedEmail,
  buildAccountVerificationEmail,
  buildPasswordResetEmail,
  buildWelcomeEmail,
} from '../../emails/mappers/emailPayloads.mapper.js'
import {
  EMAIL_EVENTS,
} from '../../emails/constants/emailEvents.constants.js'
import {
  hasCustomerVerificationSender,
  queueEmail,
} from '../../emails/services/emailProvider.service.js'

import { getAuthBaseURL, getAuthSecret, getTrustedAuthOrigins } from '../../../config/env.js'
import { sanitizeReturnedAuthResponse, verifySessionRevocation } from '../utils/authResponse.js'
import { logOperationalFailure } from '../../../shared/utils/operationalLog.js'
import { sessionCookieOptions } from '../utils/sessionCookies.js'
import { findAppleOwner } from '../repositories/customerApple.repository.js'
import { appleInternal, getAppleConfig, validateAppleIdentity } from '../utils/customerApple.js'
import { customerAuthLocation, CUSTOMER_AUTH_RATE_IP_HEADER } from '../utils/customerAuthLocation.js'
import { deliverCustomerPasswordReset, isCustomerResetVerification, isEligibleCustomerRecovery, requireEligibleCustomerReset } from './customerRecovery.service.js'
import { customerVerificationLink, customerVerificationStart, requiresCustomerEmailVerification } from '../utils/customerVerification.js'
import { customerPasswordResetLink } from '../utils/customerPasswordReset.js'
import {
  allowsGoogleRequest,
  CUSTOMER_GOOGLE_PILOT_HEADER,
  getCustomerGoogleConfig,
  googleOwnsEmail,
  googleReturnUrl,
  guardGoogleStart,
  matchesGooglePilotAccount,
  withoutSocialTokens,
} from '../utils/customerGoogle.js'

const dashboardKey = process.env.BETTER_AUTH_API_KEY
const google = getCustomerGoogleConfig()
const apple = getAppleConfig()

async function ignoreNonCustomerSession(ctx) {
  const { authCookies, internalAdapter, secret } = ctx.context
  const token = await ctx.getSignedCookie(authCookies.sessionToken.name, secret)
  if (!token) return
  const current = await internalAdapter.findSession(token)
  if (current && !isCustomerRole(current.user)) {
    // Treat staff sessions as anonymous before native reads, refreshes or mutations.
    // The session table is shared; do not revoke the staff session here.
    return { context: { headers: new Headers({ cookie: '' }) } }
  }
}

export const customerAuth = betterAuth({
  appName: 'Doggy Ent',
  logger: { disabled: true },
  onAPIError: {
    onError: error => logOperationalFailure('CUSTOMER_AUTH_FAILED', error),
    ...(google && { errorURL: googleReturnUrl(google.origin, 'not-completed') }),
  },
  basePath: '/api/customer-auth',
  secret: getAuthSecret(),
  baseURL: getAuthBaseURL(),
  trustedOrigins: getTrustedAuthOrigins(),
  ...(google || apple ? {
    socialProviders: {
      ...(apple && { apple }),
      ...(google && { google: {
        clientId: google.clientId, clientSecret: google.clientSecret, redirectURI: google.redirectURI,
        accessType: 'online', includeGrantedScopes: false,
        mapProfileToUser: () => ({ image: null }),
      } }),
    },
    account: {
      accountLinking: { enabled: Boolean(apple), disableImplicitLinking: true, allowDifferentEmails: false },
      updateAccountOnSignIn: false,
    },
  } : {}),
  advanced: {
    ...sessionCookieOptions(process.env.NODE_ENV === 'production'),
    ipAddress: { ipAddressHeaders: [CUSTOMER_AUTH_RATE_IP_HEADER] },
  },
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  session: { cookieCache: { enabled: false } },
  plugins: dashboardKey ? [
    dash({ apiKey: dashboardKey }),
    customerAuthLocation(),
  ] : [],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === '/reset-password' || ctx.path === '/reset-password/:token') await requireEligibleCustomerReset(ctx)
      const action = apple && ctx.headers?.get(appleInternal)
      if (ctx.path === '/sign-in/social' && !(action === 'sign-in' && ctx.body?.provider === 'apple')) guardGoogleStart(ctx, google)
      if (ctx.path === '/link-social' && !(action === 'link' && ctx.body?.provider === 'apple')) throw new APIError('NOT_FOUND')
      if ((ctx.path === '/callback/apple' || (ctx.path === '/callback/:id' && ctx.params?.id === 'apple'))
        && action !== 'callback') throw new APIError('NOT_FOUND')
      const googleCallback = ctx.path === '/callback/google'
        || (ctx.path === '/callback/:id' && ctx.params?.id === 'google')
      if (googleCallback && !allowsGoogleRequest(google, ctx.headers?.get(CUSTOMER_GOOGLE_PILOT_HEADER))) {
        throw new APIError('NOT_FOUND')
      }
      return ignoreNonCustomerSession(ctx)
    }),
    after: createAuthMiddleware(async (ctx) => {
      await verifySessionRevocation(ctx)
      const sanitizedPayload =
        await sanitizeReturnedAuthResponse(
          ctx.context.returned,
        )

      if (!sanitizedPayload || sanitizedPayload instanceof Response) {
        return
      }

      if (customerVerificationStart && ctx.path === '/sign-up/email' && sanitizedPayload.user) {
        return ctx.json({ ...sanitizedPayload, verificationPending: true })
      }
      return ctx.json(sanitizedPayload)
    }),
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
    // Already-existing customers keep access; the persisted session hook gates the new cohort.
    autoSignIn: !customerVerificationStart,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({
      user,
      url,
      token,
    }, request) => {
      if (!isEligibleCustomerRecovery(user)) return
      await deliverCustomerPasswordReset(
        buildPasswordResetEmail({
          user,
          url: customerPasswordResetLink(token, url, request?.headers.get('origin')),
        }),
      )
    },
  },
  emailVerification: {
    sendOnSignUp: Boolean(customerVerificationStart),
    autoSignInAfterVerification: false,
    expiresIn: 30 * 60,
    beforeEmailVerification: async user => {
      if (user.role !== AUTH_ROLES.CUSTOMER || user.status !== ACCOUNT_STATUS.ACTIVE) {
        throw new APIError('FORBIDDEN', { message: 'This account cannot be verified.' })
      }
    },
    sendVerificationEmail: async ({
      user,
      token,
      url,
    }, request) => {
      if (!customerVerificationStart || !hasCustomerVerificationSender()
        || user.role !== AUTH_ROLES.CUSTOMER || user.status !== ACCOUNT_STATUS.ACTIVE) return
      try {
        const result = await queueEmail(buildAccountVerificationEmail({
          user, url: customerVerificationLink(token, url, request?.headers.get('origin')), event: EMAIL_EVENTS.ACCOUNT_VERIFICATION,
        }))
        if (result.status !== 'SENT' && !(result.status === 'DUPLICATE' && result.delivery?.status === 'SENT')) {
          logOperationalFailure('CUSTOMER_VERIFICATION_NOT_SENT', { code: 'DELIVERY_NOT_CONFIRMED' })
        }
      } catch (error) {
        logOperationalFailure('CUSTOMER_VERIFICATION_NOT_SENT', error)
      }
    },
  },
  user: {
    async validateUserInfo({ user, source }) {
      if (source.oauth?.providerId === 'apple') return validateAppleIdentity(findAppleOwner, user, source)
      if (source.oauth?.providerId !== 'google') return
      if (!googleOwnsEmail(source.oauth.profile, user.email)
        || !matchesGooglePilotAccount(google, user.email, source.oauth.profile) || source.action === 'link-account') {
        return { error: 'google_account_unavailable' }
      }
      if (source.action === 'sign-in') {
        const existing = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true, status: true, email: true } })
        if (existing?.role !== AUTH_ROLES.CUSTOMER || existing.status !== ACCOUNT_STATUS.ACTIVE
          || existing.email !== user.email) return { error: 'google_account_unavailable' }
      }
    },
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: AUTH_ROLES.CUSTOMER,
        input: false,
      },
      status: {
        type: 'string',
        required: false,
        defaultValue: ACCOUNT_STATUS.ACTIVE,
        input: false,
      },
    },
  },
  // Redact tokens in the response hook, not the engine's internal renewal fields.
  databaseHooks: {
    ...((google || apple) && { account: { create: { before: async account => withoutSocialTokens(account) } } }),
    verification: { create: { before: async proof => {
      if (!isCustomerResetVerification(proof.identifier)) return
      const user = await prisma.user.findUnique({ where: { id: proof.value }, select: { role: true, status: true } })
      if (!isEligibleCustomerRecovery(user)) return false
    } } },
    session: { create: { before: async session => {
      const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { status: true, role: true, emailVerified: true, createdAt: true } })
      if (!isCustomerRole(user)) {
        throw new APIError('UNAUTHORIZED', { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' })
      }
      if (requiresCustomerEmailVerification(user)) {
        throw new APIError('FORBIDDEN', { code: 'EMAIL_NOT_VERIFIED', message: 'Verify your email before signing in.' })
      }
      return user?.status === ACCOUNT_STATUS.ACTIVE ? { data: session } : false
    } } },
    user: {
      create: {
        after: async (user) => {
          await prisma.customerProfile.upsert({
            where: {
              userId: user.id,
            },
            create: {
              userId: user.id,
            },
            update: {},
          })

          await prisma.customerNotificationPreference.upsert({
            where: {
              userId: user.id,
            },
            create: {
              userId: user.id,
            },
            update: {},
          })

          await prisma.customerAccountEvent.create({
            data: {
              userId: user.id,
              type: 'ACCOUNT_CREATED',
              message: 'Customer account created.',
              changedByType: 'SYSTEM',
            },
          })

          // Google verifies the address; enabling sign-in does not enable welcome sends.
          if (!customerVerificationStart && !user.emailVerified) {
            await queueEmail(buildWelcomeEmail(user))
            await queueEmail(buildAccountCreatedEmail(user))
          }
        },
      },
    },
  },
})

export async function getCustomerSessionFromRequest(req) {
  const session = await customerAuth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  })
  return isCustomerRole(session?.user) ? session : null
}

export async function getCustomerUserFromRequest(req) {
  const session = await getCustomerSessionFromRequest(req)

  return session?.user?.status === ACCOUNT_STATUS.ACTIVE && !requiresCustomerEmailVerification(session.user) ? session.user : null
}

export function isCustomerRole(user) {
  return user?.role === AUTH_ROLES.CUSTOMER
}

export function isAdminRole(user) {
  return user?.role === AUTH_ROLES.ADMIN
}

# Google Sign-In Production Candidate

## Scope And Baseline

- Production Google sign-in requested for `https://chaseandevie.com`.
  The separate Chase and Evie Dev project stays in Testing. Do not add the
  official redirect to a client in that project or create a localhost
  credential for this release.
- Railway's active API is based on `main` at `86b4fed`. The storefront's
  current deployed password-reset fix is based on `074040c`. The
  `release/google-sign-in` candidate ports Google changes from `d4bcd6f`
  onto the API baseline and carries forward the two deployed reset files
  and regression test. No schema, package, wallet, or Admin UI change.
- Both Vercel projects disable automatic deployments from the candidate
  branch. Do not merge to `main` until the release path explicitly
  preserves the newer independently deployed Admin build. No provider
  variables, live deployment, payment, refund, or policy changes here.

## Candidate Checks

- Storefront build and all 852 client tests passed.
- Server build and all 937 server tests passed without provider credentials.
- These checks do not cover a real Google account or native Stripe wallets.

## Production Gates

1. Use the separate `chase-and-evie-co` Google project. Choose a support
   address approved for public display and a developer contact. Confirm
   the official domain is verified and provide the real homepage, privacy
   policy and terms links. The checked-in privacy and terms pages are
   explicit drafts; the store owner must approve their final text, and the
   privacy notice must describe how Google identity data is used. See
   [Google's production OAuth policies](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)
   and [branding requirements](https://support.google.com/cloud/answer/15549049).
2. Create a Web application client with the single authorized redirect
   `https://chaseandevie.com/api/customer-auth/callback/google`, no
   JavaScript origins, and only `openid`, `email`, and `profile`. Keep the
   secret only in Railway; `CUSTOMER_GOOGLE_ORIGIN` must be the canonical
   HTTPS origin. Do not change other auth, mail, or payment variables.
3. Verify the release PR, exact artifacts, database migration status, and
   rollback targets. Test the real Google flow with an owner-approved
   account before public launch. Verify account/session, cancellation,
   credential-account linking safeguards, checkout return, guest checkout
   and existing email sign-in. Do not treat automated or simulated sign-in
   checks as proof of the live consent and callback flow.
4. Keep wallet acceptance separate: Apple Pay and Google Pay orders and
   refunds only on the isolated Stripe Sandbox checkout and test database.

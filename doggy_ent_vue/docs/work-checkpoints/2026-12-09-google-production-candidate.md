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
  branch. The Admin ignored-build command skips only the reviewed release
  merge subject `feat(auth): release Google sign-in (#115)` on first
  parent `86b4fed`, preserving the newer, independently deployed Admin
  artifact. If the target base or merge message changes, stop and review
  this guard before merging. No hosting settings or deployments changed.

## Candidate Checks

- Storefront build and all 852 client tests passed.
- Server build and all 937 server tests passed without provider credentials.
- The follow-up OAuth suite passed 7 tests, including the production
  Secure, HttpOnly, host-only state and session cookie test. It uses the
  real auth configuration with a simulated provider and memory database.
- These checks do not cover a real Google account or native Stripe wallets.

## Production Read-Only Checks

- Official storefront, sign-in, auth readiness, guest session and Railway
  health gave HTTP 200. Readiness did not advertise Google, the anonymous
  session had no customer, and the Admin login returned HTTP 302 to Vercel
  Authentication. No production account was used or created.
- The exact candidate and active API baseline have identical migration
  files, Prisma config and startup behavior. After the public endpoint
  failed TLS verification, the signed-in Railway database viewer
  confirmed all 29 migration records match candidate names and SHA-256
  checksums; none are unfinished or rolled back. No TLS bypass or
  database writes. Recheck if the source or database target changes.
- The owner accepted Google's policy and saved official project branding.
  The canonical homepage and authorized domain are set in Google, and
  the app remains External / Testing. Site ownership verification is
  separate. With the owner's approval, the unused original credential
  was disabled at Google (not deleted). Google showed one enabled
  replacement and one disabled credential. The original must not be
  re-enabled. No old-credential exchange attempted; replacement
  acceptance still needs real sign-in.
- Transferred the new secret directly to the production Railway API with
  no local copy. Railway reports exactly `GOOGLE_CLIENT_ID` and
  `GOOGLE_CLIENT_SECRET` staged, neither live. `CUSTOMER_GOOGLE_ORIGIN`
  stays unset. The active Railway revision remains `86b4fed`. No deploy,
  GitHub merge, Admin, or payment changes were made. Do not deploy the
  staged patch until the release plan is approved.

## Proposed Privacy Disclosure (For Review Only)

> Google sign-in is optional. When you use it, Google shares your name,
> email, whether the email was verified, and an account identifier with us.
> We use this information to create and recognize your shop account and
> protect access to your account and orders. Our account system stores
> your name, email, verification status and the Google account identifier.
> We do not keep your Google profile photo or OAuth tokens in your shop
> account, and this feature does not access Gmail messages or Google Drive
> files. You can use email sign-in or shop as a guest instead.

Before incorporating this text in the public notice, confirm the deployed
auth service and operations dashboard's processing, retention, request
handling, and business disclosures in the
[policy inventory](../prelaunch/policy-and-storage-inventory.md#owner-approval-checklist).
Keep the public pages labeled drafts until the actual Privacy and Terms
updates are approved. [Google data disclosure requirements](https://developers.google.com/terms/api-services-user-data-policy)

## Production Gates

1. Use the separate `chase-and-evie-co` Google project. Choose a support
   address approved for public display and a developer contact. Confirm
   the official domain is verified and provide the real homepage, privacy
   policy and terms links. The checked-in privacy and terms pages are
   explicit drafts; the store owner must approve their final text, and the
   privacy notice must describe how Google identity data is used. See
   [Google's production OAuth policies](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)
   and [branding requirements](https://support.google.com/cloud/answer/15549049).
2. Keep the Web application client on the single authorized redirect
   `https://chaseandevie.com/api/customer-auth/callback/google`, no
   JavaScript origins, and only `openid`, `email`, and `profile`. Keep the
   secret only in Railway; `CUSTOMER_GOOGLE_ORIGIN` must be the canonical
   HTTPS origin. Leave the origin unset until both the API and storefront
   gateway have been verified at the exact release revision. Do not
   change other auth, mail, or payment variables.
3. Verify the release PR, exact artifacts, current migration status, and
   rollback targets. On the official domain, the API and storefront
   callback gateway must both be deployed before a real sign-in test can
   run. Keep Google off for shoppers during that rollout. For a private
   first test, use a shop-side tester gate: Google's Testing status is not
   a private access gate for the basic identity scopes.
   [Google's Audience rules](https://support.google.com/cloud/answer/15549945)
   Use an owner-approved Google account. Verify a persisted session, a
   safe cancellation, no automatic linking of password accounts, return
   to checkout with the existing bag and details, guest checkout and
   existing email sign-in. Do not treat simulated sign-in checks as proof
   of the real consent and callback flow.
4. Keep wallet acceptance separate: Apple Pay and Google Pay orders and
   refunds only on the isolated Stripe Sandbox checkout and test database.

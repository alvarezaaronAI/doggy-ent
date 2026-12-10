# Public Google Sign-In

The owner requested a public button without a tester IP and will perform the
real sign-in once it is live. Use the existing shared Vue form in Account and
checkout. No Admin, payment, migration, schema or credential changes.

## Implementation

- `feat/public-google-sign-in` adds an explicit public production mode.
  Unknown or absent modes stay off. Private pilot behavior is unchanged.
- For public access, the API requires `CUSTOMER_GOOGLE_MODE` in public mode,
  a canonical `CUSTOMER_GOOGLE_ORIGIN`, the existing server-only Google
  credentials, and no residual tester configuration. Vercel must enable the
  server-only `CUSTOMER_GOOGLE_PUBLIC_TRANSPORT` on the official storefront.
  Readiness, OAuth start and callback all require the verified Vercel
  storefront proof and a matching mode assertion. Public mode removes
  only the one-email/one-address gate. Pilot-only transport cannot enable
  public access, and setting both transport flags disables both.
- Better Auth uses the existing provider binding, no implicit email linking,
  verified addresses, and no persistence of Google OAuth tokens or profile
  photos. Verified Google signup does not trigger welcome emails. Email
  signup, email sign-in and guest checkout remain separate.

## Verified

- Local server build, storefront build, 970 server tests and 1,047 client
  tests passed. The Google flow uses fixtures, not a live Google account.
- Google Cloud shows the official project as External / Testing. Publish
  app is disabled and points to incomplete Branding. The official
  homepage and authorized domain are set; the Privacy Policy and Terms
  of Service fields are empty. Domain ownership verification was not
  verified in this pass. No console settings were changed.

## Proposed Privacy Addition (Not Approved)

Google sign-in is optional. When you choose it, we receive basic account
information from Google. We save your name, email address, verification
status and a Google account identifier to create and recognize your shop
account and protect access to it. We do not store your Google profile photo
or Google access, refresh or ID tokens in the shop account, and we do not
access Gmail or Google Drive. The shop uses sign-in cookies and may record
browser and network information for security. When enabled, our Better
Auth operations dashboard receives account and sign-in information for
monitoring. You can sign in by email or check out as a guest instead.
Choosing Google is not consent to marketing.

Before using this text, confirm dashboard access, data handling and
retention, the business operator and contact, and how privacy requests
are handled. This supplements an approved notice; it is not a complete
policy or permission to publish one.

## Activation Gate

1. Publish approved effective Privacy and Terms pages, including actual
   Google identity-data use. Current pages explicitly say they are not
   effective. Use the [policy inventory](../prelaunch/policy-and-storage-inventory.md)
   and the [production OAuth checklist](2026-12-09-google-production-candidate.md).
2. Confirm Google production branding, domain verification and the existing
   exact HTTPS redirect; configure the real policy links. Google's
   [OAuth policies](https://developers.google.com/identity/protocols/oauth2/policies#host-a-homepage-for-production-apps)
   and [branding requirements](https://support.google.com/cloud/answer/15549049)
   apply even though this feature does not request Gmail or Drive access.
3. Release only the reviewed scoped code to production, fix the documented
   Admin build guard if needed to preserve the existing Admin artifact,
   and verify API/storefront before enabling their public switches. Preserve
   existing auth, provider, database and payment settings. Do not use a
   wholesale integration merge to deploy this isolated change.
4. Owner tests using a normal system browser on the official domain; real
   signup, repeat sign-in and checkout return are not proven by fixtures.
   To turn Google off, disable the Railway public mode and remove the
   canonical Google origin before rolling back to a pre-pilot API. Disable
   the Vercel transport when no public/pilot rollout needs it. Existing
   Google-only accounts will temporarily lose that sign-in option while off.

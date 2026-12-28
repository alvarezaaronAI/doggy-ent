# Branded Storefront Domain

Date: 2026-12-01 Pacific. Branch: `feat/branded-storefront-domain`.
The owner approved domain and DMARC setup, with hosted auth and checkout
checks before redirecting the previous address. No spending approved.

## Verified DNS And Hosting

- Added `_dmarc.chaseandevie.com` TXT `v=DMARC1; p=none` in the existing
  Vercel DNS zone. Both authoritative nameservers returned one record.
  No enforcement or report mailbox was configured. Existing Resend records,
  sender, credentials, nameservers and billing were not changed.
- Attached `chaseandevie.com` to the existing production storefront project.
  Vercel verified it and HTTPS returned the same shop shell as the previous
  address. `doggy-ent.vercel.app` remains independent of any redirect.
- Keep `dev-main` and this task branch disabled for deployment in both
  Vercel projects. The shared live API is not a staging backend. Keep hosted
  staging off until an isolated test API and database, protected Preview,
  and any costs are approved.

## Local Verification

The installed Better Auth engine fixtures verify that alternate-host
signup and resend keep the checkout return and draft key, and other
trusted origins cannot choose the email host. Branded password reset
redeems its proof via the existing single-use boundary; staff and inactive
customers remain ineligible. Client rendering preserves legacy proof
links, rejects duplicate fragment proofs, and never renders the proof.
Local suites passed: client 845, server 931, staff gateway 7; server,
storefront and staff builds passed. No provider sends or payments in QA.

## App And Activation Order

1. Deploy the reviewed client/server source with the production hostname
   still unchanged. No schema, existing sessions, customer, Stripe, staff,
   receipt or mail provider settings change in the source release.
2. Set `FRONTEND_URL` to the branded canonical origin, keeping exactly
   the old storefront as optional `CUSTOMER_STOREFRONT_ALT_URL` during
   transition. Preserve all other trusted origins, including the staff
   site, and do not change `BETTER_AUTH_URL`. Verify Railway staged values
   by name and scope before the single rollout.
3. Verification and reset email buttons choose only the exact requesting
   storefront, canonical or alternate; unrelated/missing origins fall back
   to canonical. Verification signup and resend preserve checkout on the
   originating host. Newly issued reset proofs stay in the storefront link
   fragment; the native redemption engine and old query-link support remain.
   The mail image origin stays canonical.
4. Use the owner-approved fresh inbox for at most one verification and one
   reset. Check Resend delivery, actual confirmation, reset and sign-in, and
   signed-in/guest checkout on the branded address up to payment. Do not place
   an order or process payment. Confirm the older address also works. Accounts
   and orders are shared, but browser sessions and drafts do not follow a
   hostname change. Do not announce or redirect before acceptance.
5. If transition checks fail, retain the old address and restore the previous
   single canonical setting and prior source if necessary. Do not change
   registration, keys, Stripe or Resend DNS records to roll back. Keep the
   old host reachable for links already in inboxes; then test path and query
   continuity before enabling a redirect.

## Hosted Acceptance (2026-12-02)

The shared account form is live. One signup verification and one password reset
arrived at the approved test inbox, with branded links and DKIM/DMARC pass.
Better Auth denied unverified sign-in, then confirmed verification and accepted
the new password after reset. Signed-in checkout reached its confirmed total
and Stripe Sandbox payment with no order or charge. See the [release and QA evidence](2026-12-01-shared-account-entry.md#production-release-and-hosted-qa),
including the separate local shipping-draft restore test.

`doggy-ent.vercel.app` still serves its own routes without a redirect. No DNS
records, provider keys, payment settings, or protection settings were changed.
Before a later redirect, verify legacy link/path/query handling and explicitly
account for old-origin sessions and bags, which do not cross hostnames.

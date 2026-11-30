# Verified Customer Signup Checkpoint

Date: 2026-11-28 (Pacific). Branch: `feat/verified-customer-signup`, based on
`origin/dev-main` at `0c61d294`. Work is isolated from the primary worktree. No
commit, push, merge, deployment, production data write, or provider config change.

## Implemented

- Account page and checkout signup use first, optional middle and optional last
  name, plus matching email and password confirmation. Existing name storage and
  maximum password guard remain unchanged; the visible rule shows only the minimum.
- The opt-in server cutoff `CUSTOMER_VERIFICATION_REQUIRED_FROM` blocks sessions
  for new unverified customers without retroactively locking out existing users.
  Signup stores a pending record, and blocked sign-in can lead to email resend.
  Resend is account-neutral; missing, mocked or test-only sender config blocks
  new pending signups before creation when the gate is active. Guest checkout
  remains available. Checkout resend stays inside the dialog so the shopper's
  in-progress details are not cleared by navigation.
- Better Auth owns the 30-minute proof. The storefront scrubs the proof from the
  URL and requires a confirmation click, with resend for invalid or expired links.
  Verification does not create a session; customers can shop or sign in. Existing
  Resend adapter delivers the branded verification email. Verification attempts
  reserve capacity through existing delivery records: 70 daily / 2,390 monthly
  units and a one-minute recipient cooldown. This is not an account-wide quota.

## Verification

- `npm run build` in `server`: passed, including Prisma generation. Full server
  suites passed (918 tests), including native Better Auth verification with a
  memory fixture. No Prisma schema or migration change.
- `npm test` in `client`: passed all three tiers (834 tests). `npm run build` in
  `client`: passed. Independent QA identified the pending-session and checkout
  resend issues; the final tests include regressions for both.
- Local disposable Postgres: existing 29 migrations, pending signup/no session,
  sign-in rejection before proof, generic resend, reservation cooldown, valid
  proof/no automatic session, subsequent sign-in, and public guest shipping passed.
- ChatGPT browser: mismatched email blocked review; corrected split-name form
  reached Check your email; guest checkout remained linked; a fake inbox link
  reached the confirmation page; verification returned to the storefront.
- One real send attempt to the owner-approved Gmail was rejected by Resend (403:
  test-only sender recipient restriction). Apple Mail had no matching message.
  Neither the local fake inbox nor a provider acceptance response substitutes for
  real inbox verification. The later owner-inbox test below used a different,
  explicitly approved recipient: the inbox on the Resend account.
- Resend test-address follow-up: one harmless request to the documented
  `delivered@resend.dev` simulator using the standard test sender returned 200.
  The send-only key could not read the event (401); the signed-in Resend dashboard
  showed **Delivered**, and Domains showed **No domains yet**. No account, link,
  customer data or real inbox was involved. This confirms provider connectivity
  for the test sender, not custom sender verification or customer delivery.
  Resend documents an [official Codex plugin](https://resend.com/codex); it is
  separate from the store's sending key and is not required for this test.
- Owner inbox follow-up: the Resend plugin was connected with Send access; its
  domain read was denied, and no wider permissions were granted. Using the
  existing send-only store key, exactly one isolated signup triggered the actual
  Better Auth callback, delivery record, and server-rendered verification template.
  Both art assets returned HTTPS PNGs. Resend accepted one message; Apple Mail
  showed it in the inbox with the branded header, action button and expiry copy.
  The provider request used a QA subject, Resend's test sender, and an isolated
  local action destination. No production URL received the test proof. Pending
  signup/sign-in denial, proof acceptance without a session, and sign-in after
  verification passed on the temporary local database. The email client's link
  was inspected but not followed: the test sender rewrote it through a tracking
  redirect despite the template's attribute. The QA process was stopped and its
  disposable database removed. No customer mail or production settings changed.

## Resume and Release

1. Leave verification off and keep the task branch unpublished. Confirm a domain
   the owner controls and verify it in Resend. This need not be the storefront
   URL. The Vercel-assigned storefront hostname is not a DNS zone we control.
   Use an address on the owned domain as the server-side sender. Keep Resend open
   and click tracking off at the domain level; do not rely on an HTML attribute.
   Do not change Better Auth keys.
2. With an approved inbox and a bounded send from the verified sender, repeat
   branded verification using isolated data. Verify the actual delivered button
   points directly to the expected HTTPS storefront before using it; then test
   sign-in before/after and guest checkout. A missing email, rejection, or
   tracking redirect continues to block activation.
3. After the real delivery gate passes, use Git Steward for scoped PRs and exact
   review/CI checks, then Release Operator for Railway/Vercel verification. Keep
   the gate off until the matching frontend and backend are serving. Record the
   approved cutoff at activation and repeat production acceptance without
   changing existing users, keys or payment settings. If legitimate new signups
   cannot receive mail, disable the cutoff and verify the recovery path.

The [custom sender follow-up](2026-11-29-custom-sender-qa.md) supersedes the
pending domain and isolated delivery portions above. Hosted HTTPS acceptance
and any production activation remain separate.

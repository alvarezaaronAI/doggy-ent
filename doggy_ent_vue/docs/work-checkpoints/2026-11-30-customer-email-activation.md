# Customer Email Activation

Date: 2026-11-30 Pacific. Branch: `fix/customer-email-activation`. Follow-up
to the [verified signup release](2026-11-29-verified-signup-release.md) and
[checkout verification return](2026-11-29-checkout-verification-return.md).

## Preflight And Changes

- The owner confirmed the local account-email test worked. Local records
  independently confirmed verified signup and Resend acceptance for a
  password reset. Real checkout-inbox carryover was not independently
  confirmed; isolated checkout and draft tests are documented separately.
- Production storefront, staff, and API match `3d0e406` with activation
  off, no staged Railway patch, and 29 applied migrations reported on its
  last startup. Resend shows the sending domain verified, on Free, with
  transactional overages off. No production mail credential was present.
  The production dashboard, auth keys, payment mode and customer data are
  unchanged. Do not repurpose the local test sending key for production.
- Restrict customer reset issuance and redemption to an active customer
  using fresh role/status reads. Keep generic responses and native proof
  expiry, single-use consumption and session revocation. Staff login and
  guest checkout are unchanged.
- Both account security email types reserve against the shared application
  budget before delivery: 80/day and 2,400/month UTC, with ten reserved
  slots for resets and a one-minute per-event recipient cooldown. The
  provider plan limit still includes mail sent outside this budget. No new
  provider acceptance is claimed without a provider message ID.
- Add the 30-minute, same-browser checkout-draft description to Cookies &
  Storage. Leave production and integration branch settings unchanged;
  skip this specific task branch in both Vercel projects so no preview can
  inherit the production API.

## Verification And Rollout

Local client (844 tests), server (930), and admin gateway (7) tests passed,
as did server and both Vue builds. Tests used synthetic accounts and
mocked mail. No live account was created or email initiated by QA.
A disposable PostgreSQL check confirmed the reset reserve and concurrent
same-inbox cooldown using the actual budget repository.

1. Verify the task and release PRs' exact heads and Quality checks, and the
   production migration ledger and rollback baseline. Release source with
   customer email settings still off. No schema migration is added here.
2. Create a separate sending-only Resend credential scoped to the verified
   domain. Save the credential as `RESEND_API_KEY` on the Railway
   production API only, without deploying the credential by itself.
3. Stage the verified `RESEND_FROM_EMAIL` and a fixed
   `CUSTOMER_VERIFICATION_REQUIRED_FROM` UTC cutoff together with the key.
   Verify the patch contains only the expected variables and the cutoff is
   at or just before activation. Deploy once. Do not enable
   `CHECKOUT_RECEIPT_SEND_ENABLED` or change payment settings.
4. Verify readiness, guest checkout, existing sign-in, and staff boundary.
   Have the owner trigger authorized, bounded hosted tests and confirm
   actual inbox delivery and HTTPS link completion before calling the
   activation verified.
5. If sending or startup fails, turn off the sender and cutoff together;
   removing only the cutoff would allow legacy welcome emails with a live
   provider. Recheck signup, guest checkout and existing sign-in. Keep
   pending accounts and audit history. No data restore for config rollback.

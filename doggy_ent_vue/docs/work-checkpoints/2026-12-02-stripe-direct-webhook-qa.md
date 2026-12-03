# Direct Stripe Sandbox Webhook QA

Date: 2026-12-02 Pacific. Source-only branch: `test/stripe-webhook-delivery`.
Prior [refund sync](2026-12-02-stripe-order-refund-sync.md) is already merged
into `dev-main`. Keep production `main`, the public shop, existing Admin,
Railway production data and live Stripe untouched.

## Inventory And Test Evidence

- Read-only hosting inventory found no isolated non-production API or
  Postgres service in the connected Railway workspace and no verified protected
  Vercel dev deployment bound to an isolated backend. Historical previews
  are not test targets; those preview settings used the production API.
- In Chase and Evie Sandbox, both the classic webhook endpoint list and the
  newer event destination list were empty. No destination was added, no
  provider setting changed, and no additional Stripe payment or refund was made.
- The server regression signs a local fixture and runs the actual handler and
  reconciliation service with a mocked Stripe read and order store. A temporary
  read failure returns 503 and persists nothing. The same event then returns
  200 and reconciles the canonical refund; a duplicate leaves the Admin
  projection and fulfillment unchanged. The restricted offline runner also
  includes the Admin payment status, filter, amount and sync regressions.
  These are not hosted delivery or timing proof.
- `npm run payments:test` passed 512 server and 402 client tests.
  `npm run test:payment-safety` passed all nine runner safety tests.

## Next Approved Operation

Identify an existing approved isolated dev stack, or get approval for its
provisioning and any cost before creating one. Use fresh development Postgres,
dummy data, isolated credentials and a protected dev Admin. Verify exact
source SHA, DB/gateway targets and Sandbox account before running the dev
migration. Do not duplicate the production database or variables. Disable
customer email, automatic receipts, tax and shipping-provider calls for this run.

1. Expose only the Stripe receiver over a Stripe-reachable HTTPS route
   and keep the Admin, database and other dev services private. The receiver
   must verify Stripe signatures; do not weaken access protection for Admin
   or the rest of the app. Register a snapshot destination in Chase and Evie
   Sandbox for the events in the [refund sync checkpoint](2026-12-02-stripe-order-refund-sync.md).
   Keep its signing secret only on the dev API, separate from the checkout
   recovery secret and all production settings.
2. Create one isolated dummy order with a Sandbox card. Establish a Paid
   baseline in protected Admin using one Sync from Stripe before any refund
   if needed. To observe a real retry, withhold only the new destination
   secret from the isolated receiver initially; send one partial refund and
   verify the same event gets an initial 503 in Stripe Workbench. Set the
   secret securely in dev and wait for Stripe's scheduled retry to get 2xx.
   Capture both attempts for the same event. Do not use manual resend as
   evidence that the automatic scheduler ran.
3. Reload protected Admin without pressing Sync from Stripe. Verify Partially
   refunded, settled amount and remaining balance. Refund the remainder in
   Sandbox and verify delivery and Refunded status/filter in Admin. Manually
   resend the earlier event to a healthy receiver and confirm that financial
   state does not regress or double-count; the verification timestamp may
   refresh. Use the account-verified link in Stripe payment, not the link
   built from browser config in Internal record. Check the same order,
   inventory, fulfillment history and absent emails/shipments after processing.
4. Record outcomes without raw payloads or secrets. Only remove or retain
   task-owned resources under agreed cleanup/retention rules. Keep the live
   path disabled. Checkout interruption recovery (separate signed endpoint),
   supported-device wallet/3DS QA, dispute-state acceptance, and reviewed
   live reconciliation/alerts and rollback remain distinct release gates.
   Before live, review whether to remove or replace Admin's second,
   unverified Stripe link. Refunds are still initiated in Stripe, not in Admin.

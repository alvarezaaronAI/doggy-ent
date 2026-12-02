# Stripe Sandbox Order Verification (2026-12-02)

One owner-requested sandbox card test ran against the existing Chase and Evie
Sandbox account. The isolated Vue checkout and real API matched the then-live
source at main `86b4fed`. They used a newly initialized loopback PostgreSQL
instance with all 29 migrations and a sellable, inventory-limited local
fixture. Emails were mocked and automatic receipts, recovery, carrier calls
and tax were off for this run. The sandbox had no classic webhook endpoints
or newer Stripe event destinations. The production store, database,
inventory, settings and deploys were not changed.

- Stripe's account-scoped payment record reported `succeeded`, test mode,
  a charge, and exactly USD 13.99 received for the same payment reference
  stored on the test order.
- The actual guest checkout displayed its paid confirmation and created
  one paid order and line. The authenticated local staff order API showed
  the same order and payment reference; the signed-out guest receipt API
  denied access without proof.
- Stock was five at payment-intent creation and four after the order.
  Reloading the receipt and replaying only the same order-finalization
  request preserved the order number, one order, and the same stock
  count. No second payment confirmation, receipt email, or shipment
  was triggered.
- All task-owned app/database processes were stopped after the test. The
  sandbox payment remains visible in Stripe. No hosted order was created.

## Full Refund On The Same Charge

- Stripe confirmed exactly one successful USD 13.99 refund and the original
  sandbox charge showed fully refunded. No second payment or refund was made.
- A fresh read of the same order in local Admin still showed Paid after Stripe
  confirmed. The current Admin status editor does not issue or verify a Stripe
  refund, and the current payment webhook does not reconcile refund events.
- After verifying the full refund in Stripe, staff used the normal Admin
  status editor to record Refunded. A new authenticated browser session and
  reload showed Refunded and one Paid-to-Refunded staff history entry.
  The linked payment, one order and stock count were unchanged. No emails
  or shipments were created, and all task-owned services were stopped.
- No production environment, data, keys, or deployment changed. Automatic
  synchronization and verified refunded/net amounts in app reporting remain
  unimplemented. Partial refunds, signed refund event delivery, payment
  interruption, declines, wallets and real-money readiness were not tested.

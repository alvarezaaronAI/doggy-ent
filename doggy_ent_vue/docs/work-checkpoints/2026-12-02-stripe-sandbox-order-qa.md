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

This verifies the straightforward card checkout and replay path, not
signed webhook delivery, recovery after closing the browser during payment,
declines, refunds, wallets, or readiness for real-money payments.

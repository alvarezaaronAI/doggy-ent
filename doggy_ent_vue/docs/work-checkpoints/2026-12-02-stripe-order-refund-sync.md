# Stripe Order Refund Sync

Date: 2026-12-02 Pacific. Branch: `feat/stripe-order-refund-sync`.

## Implemented

- Store a small versioned financial snapshot on the matching Order. Stripe
  account and mode, PaymentIntent, captured charge, currency and order total
  must agree. Only succeeded refunds reduce the remaining amount. Pending
  refunds are separate. No raw provider record, card details or secrets are
  saved. Financial refresh leaves the operational order timestamp unchanged
  so manual email deduplication is not reset.
- Receive signed Sandbox notifications at `POST /api/payments/stripe/order-webhook`
  independently of checkout recovery. Listen for `refund.created`,
  `refund.updated`, `refund.failed`, `charge.refunded`,
  `payment_intent.succeeded`, `payment_intent.canceled`, and
  `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`.
  Re-read canonical Stripe state; retries cannot overwrite a newer observation.
  Unmatched refund/dispute events retry to cover an order commit race. If a
  Stripe payment does not belong to an app order, use Stripe for it.
- Admin gets independent payment status and amounts, Orders table filtering,
  a scoped Dashboard link
  and explicit Sync from Stripe. Staff-gateway and admin authorization remain
  required. No generic Stripe proxy, refund button or payment mutation.
- Admin fulfillment cancellation is not a refund. Verified full refunds, pending
  refunds and reviewed/canceled payments do not advance fulfillment; unverified
  Stripe orders must sync first when enabled. Tracking and a related fulfillment
  advance commit together. No auto-restock, email, tax change, shipment or
  alteration of an existing fulfillment history is triggered by refund sync.

## Verification

- The local Prisma migration applied all 30 migrations to a disposable
  loopback database. No migrations or configuration were applied to Railway.
- A real guest Sandbox test-card payment created one USD 13.99 order on the
  local store. Cancelling fulfillment did not refund it. Stripe then confirmed
  USD 3.00 and USD 10.99 refunds. Replaying the actual Sandbox event bodies
  with a local test signing secret changed the protected Admin order from
  Paid to Partially refunded to Refunded while fulfillment stayed Cancelled.
  Duplicate and out-of-order replay and invalid-signature rejection passed.
  The revised revision guard preserved the same one order, inventory,
  fulfillment history and email timestamp. No email or shipment was generated.
- Integrated Chrome Admin showed Refunded under Payment and Cancelled under
  Fulfillment on the same order. The Refunded payment filter found it; Paid
  hid it. A failed refresh preserved the last good snapshot, and one real
  Sync from Stripe request refreshed it with no fulfillment or history change.
- Automated: 947 server, 862 client, 7 staff gateway tests. Server and
  Admin builds passed. Commerce review findings had targeted regressions
  for concurrent observations, early delivery, and tracking guard.

## Before Hosting

No production deploy, database write, Stripe settings change or endpoint
registration. Direct Stripe delivery is not yet verified; real events were
replayed locally. An approved private Sandbox API and database can apply
the migration, set `STRIPE_ORDER_SYNC_ENABLED=true` and a separate
`STRIPE_ORDER_WEBHOOK_SECRET`, then register the reviewed Stripe Sandbox
snapshot-event destination and event types above. Confirm delivery, retries and the payment
read permissions there before any production plan. Real-money refunds and
customer emails remain separate, and the new sync path cannot run in live
Stripe mode. Do not add a public dev preview as a substitute for isolation.

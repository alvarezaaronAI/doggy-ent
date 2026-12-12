# Stripe Sandbox Wallet Checkout

## Setup And Scope

- Tested source: `dev-main` at `2e3bcf8`. Evidence branch:
  `docs/stripe-wallet-sandbox-qa`. No storefront, Admin, or API behavior
  changes; no hosted deployment or production writes.
- The old free tunnel URL could not be reserved again. Registered the exact
  new, temporary checkout host in Chase and Evie Sandbox. Stripe confirmed
  the domain enabled, non-live, and both Apple Pay and Google Pay active.
- Domain status was not the entire setup: the default Sandbox payment
  method configuration had Google Pay off. Enabled Google Pay there and
  read back both wallet preferences as on and available. Apple Pay was
  already on. This does not affect the live Stripe account.
- Both Vite builds passed. A fresh loopback PostgreSQL database applied all
  32 migrations. The HTTPS test checkout required separate access, refused
  Admin routes, and reported enabled Sandbox payments. Private Admin was
  loopback-only and required staff sign-in, verified in the real Admin Orders
  view. Email, automatic receipts,
  checkout recovery and external fulfillment were off.
- A temporary Sandbox webhook was registered for refund notifications. Unsigned
  requests were rejected, and a locally signed unrelated fixture was ignored.
  Manual Admin Sync was blocked. A successful configuration or boundary
  probe does not prove a Stripe-delivered refund reached an order.

## QA Evidence

- Independent QA: 142 server tests and 112 client tests passed for trusted
  payment, wallet/fallback, and automatic refund projection. These tests
  used fixtures, not native wallets or Stripe delivery.
- The protected checkout accepted a dummy address and quoted USD 13.98 for
  one bag with standard shipping. Owner received the test link. No native
  wallet payment or matching order appeared during the test window, so no
  refund was submitted. Stripe-to-Admin reconciliation for a native wallet
  is still unverified; do not substitute a card payment as evidence.

## Release And Cleanup

Closed the temporary checkout and both local servers, stopped the fixture
database, removed the task-only Sandbox webhook and disabled only that
temporary domain registration. Both wallets remain on in the default
Sandbox configuration. No production hosting, Stripe settings or data
were changed. Sign in with Apple remains deferred.

For the next device session, recreate a protected HTTPS checkout and register
its exact hostname in the Sandbox. Verify one charge per native wallet,
exactly one matching order per charge, and one settled refund per order in
Admin via direct signed Stripe delivery without manual Sync. Keep the public
shop out of the test.

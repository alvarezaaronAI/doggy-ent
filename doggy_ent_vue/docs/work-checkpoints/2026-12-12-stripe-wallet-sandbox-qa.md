# Stripe Sandbox Wallet Checkout

## Setup And Scope

- Tested source: `dev-main` at `2e3bcf8`. Evidence branch:
  `docs/stripe-wallet-sandbox-qa`. No storefront, Admin, or API behavior
  changes; no hosted deployment or production writes.
- The old free tunnel URL could not be reserved again. Registered the exact
  new, temporary checkout host in Chase and Evie Sandbox. Stripe confirmed
  the domain enabled, non-live, and both Apple Pay and Google Pay active.
- Both Vite builds passed. A fresh loopback PostgreSQL database applied all
  32 migrations. The HTTPS test checkout required separate access, refused
  Admin routes, and reported enabled Sandbox payments. Private Admin was
  loopback-only and required staff sign-in. Email, automatic receipts,
  checkout recovery and external fulfillment were off.
- A temporary Sandbox webhook was registered for refund notifications. Unsigned
  requests were rejected, and a locally signed unrelated fixture was ignored.
  Manual Admin Sync was blocked. A successful configuration or boundary
  probe does not prove a Stripe-delivered refund reached an order.

## QA Evidence

- Independent QA: 142 server tests and 112 client tests passed for trusted
  payment, wallet/fallback, and automatic refund projection. These tests
  used fixtures, not native wallets or Stripe delivery.
- Owner has been given the protected checkout for one native wallet order
  per available device. Apple Pay and Google Pay are not verified end to
  end until the provider reports each wallet, exactly one matching order is
  visible in Admin, and a Sandbox refund settles on that order without Sync.

## Release And Cleanup

Do not use the public shop as the test target. Retire the temporary webhook,
checkout link and fixture when the test window ends. Leave production
hosting, Stripe settings and data unchanged; Sign in with Apple is out of scope.

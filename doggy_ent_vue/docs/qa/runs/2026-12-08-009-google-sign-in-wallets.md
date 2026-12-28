# QA 009: Google Sign-In And Wallets

## Passed

- Full `npm test`: 1,027 client and 958 server tests. Storefront build and
  server build/Prisma generation passed. Source and Markdown checks passed.
- Independent wallet QA: 109 focused tests and 9 Sandbox runner safety
  tests. Broader checked subset: 512 server and 402 client tests (includes
  the focused tests); in-memory Sandbox storefront build passed. Mocked
  wallet fallback, stale totals and duplicate-payment recovery were covered.
- Google real-engine memory tests: PKCE/state, fresh and repeat account,
  cancellation, missing state cookie, unverified or non-authoritative mail,
  email collision, role/status and changed email, and no token retention.
- Chromium storefront at 1440/390 px with the real gateway, Express,
  Better Auth and a disposable loopback PostgreSQL database (30 migrations).
  Simulated Google provider; standalone signup used one card, checkout
  reused the pop-out, matching details survived sign-in, and cancellation
  let the shopper return as a guest with their bag and details. One test
  customer, no stored Google tokens, zero orders, no mail. The loopback
  services stopped and the disposable database was removed.

## Not Verified

- Real Google provider acceptance, consent/branding and the final private
  deployed callback. Dev credentials are not configured.
- Real-device Stripe Sandbox wallet sheets, authorizations, orders and
  refunds. Read-only Stripe inspection found zero registered payment method
  domains in Chase and Evie Sandbox. First register the isolated HTTPS
  checkout hostname, confirm matching Sandbox keys and use eligible wallets
  on supported browsers. Do not use the production shop as the fixture.

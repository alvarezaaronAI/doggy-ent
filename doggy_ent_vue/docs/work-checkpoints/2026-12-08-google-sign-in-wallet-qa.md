# Google Sign-In And Sandbox Wallet QA

- Clean starting point: `dev-main` at `1d61a2d`. Task branch
  `feat/customer-google-sign-in`; Git-triggered Vercel deployments disabled.
  The original branded-email workspace remains untouched.
- Add the Google button to the shared account entry Vue used by sign-in,
  signup and checkout. Use the existing sign-in view for session-confirmed
  return; no new card or route. Apple sign-in is not enabled.
- Use Better Auth for Google state and PKCE. Do not automatically link a
  credential account, admit an unverified Google email or keep Google
  tokens. Reuse encrypted checkout draft storage only for the matching
  verified shopper and bag; regular email sign-in and guest flow remain.
- Independent wallet QA passed offline: 109 focused tests, 9 Sandbox runner
  tests and broader 512 server/402 client tests (overlapping). The Stripe
  connector confirmed zero payment method domains in Chase and Evie Sandbox.
  No charges, provider changes or production data access.
- Independent auth review flagged external email ownership, cancellation and
  draft isolation. Restricted Google to authoritative mailboxes, preserved a
  tab-local failure return, and separated Google and email-verification drafts.
- Loopback HTTPS Chromium with the storefront build, actual proxy, Express
  and disposable PostgreSQL passed desktop signup and mobile checkout
  sign-in/cancellation using a simulated Google provider. See
  [QA run 009](../qa/runs/2026-12-08-009-google-sign-in-wallets.md).
- Real Google testing still needs dev-only Cloud OAuth credentials. Real
  wallet testing needs an isolated HTTPS checkout host registered in Sandbox,
  matching site/API Sandbox keys and eligible devices. No production deploy,
  live provider writes, or credentials added.

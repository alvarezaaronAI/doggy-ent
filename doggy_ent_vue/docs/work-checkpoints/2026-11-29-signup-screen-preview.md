# Signup Screen Preview

Date: 2026-11-29 Pacific. Branch: `feat/verified-customer-signup`. Follow-up
to [custom sender QA](2026-11-29-custom-sender-qa.md). No production deployment,
remote publication, customer mail, payment, key change or shared-data write.

## Preview

- On pending account creation and checkout, the sign-in action says
  **Already verified? Sign in**. The address is on its own line and long
  addresses can wrap. Checkout also states that verification comes before
  sign-in. The confirmed-email screen itself did not change.
- Open [Create account](http://127.0.0.1:5226/account/create) with any unused
  `@example.test` address and a fake password. Submit twice to reach
  **Check your email**, open the message for that address from the
  [test inbox](http://127.0.0.1:5226/preview-inbox), then follow the email
  button and confirm. Select **Sign in first** and use the same test details.
- The loopback-only server runs the real API and production-shaped storefront
  build, but intercepts email in memory and blocks external provider fetches.
  No production settings were loaded. It uses the disposable local database
  `doggy_owner_signup_preview` (29 existing migrations), no live Better Auth
  dashboard, and disabled payments. The test inbox is valid only while the local
  process runs; links expire after 30 minutes.
- Temporary runner: `/tmp/doggy-owner-signup-preview.NhyVZv/run.mjs` at the time
  of this review. PID was 87188; confirm process identity and port 5226 before
  stopping. Once review finishes, stop only this runner and drop only its
  disposable database. Do not stop the pre-existing QA Postgres cluster.

## Verification And Agents

- Git Steward fetched, confirmed the existing branch and unchanged primary
  upstreams, and kept the unrelated dirty worktree separate. No remote
  publication while owner preview is pending.
- QA Engineer independently passed 40 targeted server tests (signup, recovery,
  email and customer-auth controls) and identified that the email landing page
  sends **Sign in first** to the homepage even for customers who started in
  checkout. Signing in from the original checkout dialog preserves the
  current form. Before release, decide whether to preserve an allowlisted
  checkout return in the email link, then verify both paths if changed.
- Full client `npm test`: 836 passed. Client `npm run build:storefront` passed.
  No server code or schema changed.
- Actual browser and Postgres: checked the waiting screen, shown address and
  focus; pending sign-in blocked; one preview email per initial signup;
  branded action led directly to the confirmation; proof removed from the
  location bar; database persisted Verified; sign-in returned home and Account
  Overview survived reload. Captured both final desktop screens. Did not
  repeat hosted delivery, physical mobile or full checkout acceptance here.

## Next

The checkout-origin return follow-up is tracked in the
[checkout verification return checkpoint](2026-11-29-checkout-verification-return.md).

Get the owner's review of the two screens. The existing Vercel preview isolation
gate still applies before publishing. Then Git Steward handles the PR and
exact-head Quality checks, and Release Operator verifies any approved rollout.
Keep live sending and verification enforcement off until hosted inbox and
matching Better Auth dashboard acceptance pass.

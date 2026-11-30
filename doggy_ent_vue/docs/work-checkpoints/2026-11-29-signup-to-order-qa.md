# Signup-To-Order QA Checkpoint

Date: 2026-11-29 Pacific. `feat/verified-customer-signup` remains unpublished.
Earlier implementation, provider results and activation instructions are in the
[verification checkpoint](2026-11-28-verified-customer-signup.md).

## Fixes

- Checkout tracks submitted addresses by normalized email. Switching back to
  Create with a different address performs signup; retrying the same address
  does not create it again.
- The verification resend button and statuses render with shared Tailwind
  utilities even before any Account view loads.
- Verification fragments are not passed to Vue Router's anchor selector. The
  verification page still removes the fragment from the browser URL.
- Password reset now selects the existing branded account-security renderer,
  including the monogram and paw when the configured asset origin is HTTPS,
  dedicated reset copy/action, and the plain-text fallback.

## Evidence

- QA Engineer ran the baseline client suite and storefront build independently,
  reproduced the second-address flow, and found the lazy-stylesheet dependency.
  Commerce Guardian passed 41 targeted offline checks and identified the missing
  same-order acceptance path. QA Engineer rechecked the four fixes and found no
  new blocker in their scope. Agent work did not touch production.
- Final `npm test`: client 836 passing (11/819/6); server 921 passing (62/853/6).
  Client `npm run build:storefront` and server `npm run build` passed; Prisma client
  generated at 6.16.2. No schema or migration change. `git diff --check` passed.
- Browser against isolated Postgres: split fields and mismatch feedback; pending
  signup; sign-in rejected until explicit verification; home return; reloaded
  account remains signed in; logout; invalid verification link and resend
  cooldown; new checkout signup proof accepted without router token warnings.
- Password recovery: branded reset message in intercepted test inbox, link to
  reset page, proof scrubbed, password mismatch rejected, new password accepted,
  previous session/password rejected, and used reset link rejected.
- Checkout: fictional product, guest access; two different modal signups both
  went pending; fresh modal resend style; retained bag and delivery note when
  continuing as guest; returning member signs in; address and delivery selection
  settle to the expected total. Narrow viewport measured 520 px with no horizontal
  overflow in checkout or verification. Physical mobile-device QA remains open.
- Real repository and HTTP on disposable Postgres: member and guest orders
  finalized from already-paid fixtures. Replay reused both orders; inventory
  decremented only once each; no automatic receipts. The verified owner's browser
  listed both orders (linked and matching guest email). Another authenticated
  customer and anonymous checkout lookup could not retrieve them. A real local
  staff session retrieved both from Admin Orders API; the shopper session could
  not. No real card, Stripe provider, wallet or hosted staff UI was exercised.

## Boundaries And Next Step

Closed the task-owned server and removed only its disposable database. The build,
browser and order tests did not send email externally or modify shared data,
credentials, provider config or deployments. The alternate test Gmail was not
retried through the restricted sender. Prior real inbox acceptance used the
Resend account address; its tracked button was not followed.

Keep customer sending and the production verification cutoff off. The
[custom sender follow-up](2026-11-29-custom-sender-qa.md) covers domain
verification and a real bounded send to the approved inbox using a local-only
action link. Hosted HTTPS acceptance, Stripe test-mode checkout and hosted staff
UI acceptance remain separate. Git Steward audits and publishes the scoped work;
a live rollout requires the release checks and the owner's activation decision.

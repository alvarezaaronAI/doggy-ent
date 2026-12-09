# Private Google Sign-In On The Official Domain

## Google-Off Release

- [PR #115](https://github.com/alvarezaaronAI/doggy-ent/pull/115) merged
  into `main` at `5240a6c`, with Google off for shoppers.
- Vercel served that revision at `chaseandevie.com`, deployment
  `dpl_BxCA34BmHrqvqoAW78vhVPeWwwDt`. Admin's build for the release
  was skipped; its existing production alias still served
  `dpl_GSLPZ5TehZ3g9w7dq7nxoX1GerrJ`.
- On that same API revision, committed exactly the previously staged
  `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the production Railway
  API service. Deployment `85d44648-44fd-478a-a5e1-5ca176e8fca4`
  succeeded. No `CUSTOMER_GOOGLE_ORIGIN`, shared changes or pending patch.
- Public shop, auth readiness and API health returned 200; readiness
  omitted the Google provider. Anonymous Admin access still redirects
  to Vercel. No test account, order, mail, or migration was created.

## Pilot Candidate

- Source branch `release/google-sign-in-pilot` from `5240a6c`.
  Migrations, database package, Admin runtime, cart and payment logic
  unchanged. Both Vercel projects suppress automatic task-branch builds.
- No public mode in production. Google in production requires
  `CUSTOMER_GOOGLE_ORIGIN`, `CUSTOMER_GOOGLE_MODE=pilot`,
  `CUSTOMER_GOOGLE_PILOT_EMAIL`, `CUSTOMER_GOOGLE_PILOT_IP`, and
  `CUSTOMER_GOOGLE_PILOT_UNTIL` (UTC ISO timestamp, maximum two hours).
  The exact tester IP and fresh Gmail address are private configuration;
  never put them in source, reports, URLs or deployment logs.
- With the server-only Vercel variable `CUSTOMER_GOOGLE_PILOT_TRANSPORT`
  explicitly true, only the official storefront forwards Vercel workload
  identity and platform-verified visitor address on readiness/start/callback.
  With it off, normal readiness uses the existing rewrite and sends neither
  pilot assertion. The
  Railway API verifies exact storefront workload, origin and one address,
  strips caller-supplied pilot headers, and allows only the approved
  Google-verified Gmail profile. First enrollment uses the verified Gmail
  address; subsequent sign-ins use the stored provider binding and do not
  implicitly link another Google subject. A failed or expired pilot does not
  issue OAuth state or exchange a callback code. Pilot signup suppresses
  optional welcome/account-created email; regular email flows are unchanged.
- Local storefront build, server build, 853 client tests and 944 server
  tests passed. The provider exchange is mocked. The targeted tests
  verify identity and network denials, missing and expired pilot mode,
  callback rejection before exchange, production state/session cookies,
  no pilot welcome email, and no checkout-draft regression.
- Merge to `main` only after exact-head CI, using the exact subject
  `feat(auth): deploy private Google sign-in pilot` and first parent
  `5240a6c2f5cfc89b615908632a92792ed3bfda6c` to preserve Admin.

## Pilot Deployed, Switch Off

- [Production PR #116](https://github.com/alvarezaaronAI/doggy-ent/pull/116)
  merged at `34d9ca308f23f626d320ae4778b6d810b245e697`.
  [Integration PR #117](https://github.com/alvarezaaronAI/doggy-ent/pull/117)
  merged at `5cdce6d2fc70fa5f3bad5efbc4560cae3ff5f776`.
  Quality passed at both reviewed PR heads.
- Vercel storefront deployment `dpl_FZvQxCi2b4bbTHcrxkncqjnkRA7J`
  was READY on the official domain. Railway API deployment
  `0169f671-3a15-439e-8c41-33cff6c99721` was SUCCESS on the same
  source revision with no pending Railway patch or migrations. Admin
  still served `dpl_GSLPZ5TehZ3g9w7dq7nxoX1GerrJ`. The attempted Admin
  build `dpl_7M7fpN4tkaKxeKMhYTKSmHm5Mkd8` was rejected at configuration
  validation, not intentionally skipped: production `admin/vercel.json`
  exceeded Vercel's 256-character `ignoreCommand` limit. Shorten and
  validate the production skip rule before the next Admin release.
- Storefront, account, checkout, auth readiness, guest session and API
  health returned 200; readiness omitted Google and no customer session
  was present. The account sign-in and the checkout sign-in dialog
  showed no Google button in the in-app browser. Anonymous Admin access
  still redirected to protection. This was read-only smoke testing, not
  a Google login or a checkout order.

## Next: Real Test

1. Confirm one owner-controlled Gmail address with no shop order or
   checkout-attempt history, and obtain the exact test browser's public
   address privately. Prefer a fresh address. A prior account can only
   be reused after an explicitly authorized, scoped reset. Do not widen
   the network if the browser changes addresses; retry from the intended
   network after rechecking it.
2. Recheck both production artifacts with Google off and the verified
   Vercel workload configuration. Only during the test window, deploy
   the reviewed storefront with its pilot transport enabled, then apply
   the complete Railway pilot configuration.
3. Verify Google remains hidden from ordinary shoppers and direct
   backend requests. From the tester browser, approve Google consent,
   check account/session, repeat sign-in and cancellation, then start
   from checkout. Verify the original bag and delivery draft return
   without placing an order. Report any device/provider limitation.
4. Turn the pilot off and remove pilot-only config and Vercel transport
   when done. With
   Google off, keep normal email sign-in and guest checkout working.
   The issued tester session is not revoked just by expiring the pilot.
   **Remove `CUSTOMER_GOOGLE_ORIGIN` before rolling back to `5240a6c`**
   because the older API does not understand the pilot switch.
5. [Production OAuth requirements](2026-12-09-google-production-candidate.md)
   still apply before any public activation. Do not change Stripe mode.

## Owner Test Account Reset

- Owner selected one existing test customer for recreation through Google.
  Confirmed the Railway production target, exactly one customer, no
  associated or guest orders, no linked or guest checkout attempts, and
  no conflicting sign-in provider or pending recovery/mail.
- Created a fresh private backup and validated its archive index.
  A scoped transaction deleted exactly the authorized test customer;
  database checks verified no matching account remained and historical
  mail was preserved. No orders, staff accounts or provider records
  were changed. No test identity is recorded here.
- Do not pre-create the account through email signup: same-email account
  linking is intentionally disabled. Leave the pilot off until the owner
  is ready on the browser used to approve Google's sign-in.

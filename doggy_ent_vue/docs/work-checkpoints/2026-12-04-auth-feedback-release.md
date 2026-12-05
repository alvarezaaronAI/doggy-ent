# Account Reset And Staff Login Repair

- Branch `fix/account-recovery-admin-feedback` starts from synchronized
  `dev-main` `c56a0ff`. Original dirty checkout is untouched.
- Findings QA-006-ACCOUNT-01 and QA-006-ADMIN-01 from
  [run 006](../qa/runs/2026-12-04-006-website-browser.md).
- Scope: Vue recovery state and URL cleanup, and a persistent staff sign-in
  error announcement. No server, credential, email, or schema change.
- Verify with independent local QA agents, then one paid dummy order
  and full refund in the verified Stripe Sandbox and disposable PostgreSQL.
  No production transactions, test fixtures, Stripe/DNS changes or Railway
  rollout. Release the two frontend fixes only after all gates pass.
- Both exact candidate builds passed desktop/narrow browser smoke at
  1440/390 px. Independent Admin test passed at 1440/390/320 px against
  local Better Auth and PostgreSQL, including the accessibility tree and
  protected return. Physical screen-reader speech was not tested.
- Release candidates: `release/storefront-reset-feedback` `074040c`
  from production storefront `86b4fed`; `release/admin-signin-feedback`
  `a62c47a` from production Admin `426f499` (retains Blueprint).
  Baseline rollback IDs: storefront `dpl_8YU8QfeBJijq31SHaPUyR8Kbe8vu`;
  Admin `dpl_D2kWFK7UXgtq5ncJnNd7mC56zChB`.
- Independent account test passed on Chrome 390/1440 px against disposable
  PostgreSQL, including original same-tab path, URL cleanup and session
  revocation. See [QA run 007](../qa/runs/2026-12-04-007-auth-feedback-sandbox.md).
- Sandbox checkout/refund passed (one USD 13.99 charge and full refund).
  Real Sandbox event was replayed twice with a local signing key; Admin
  payment status was Refunded, with no manual sync, email or shipment.
  No provider destination was configured. Isolated database removed.

## Production Evidence

- Fix [PR #108](https://github.com/alvarezaaronAI/doggy-ent/pull/108) merged
  into `dev-main` at `915e334`; exact-head client/server
  [Quality](https://github.com/alvarezaaronAI/doggy-ent/actions/runs/47480520307)
  passed. Both modern builds and smoke fixtures passed. No merge to `main`.
- Storefront `dpl_6AY17qJXsHgtaYYkgD3tmA8sqovP` Ready and promoted to
  [chaseandevie.com](https://chaseandevie.com/account/reset-password).
  Live Chrome opened the same-tab password form with a synthetic fragment,
  stripped the fragment, kept the checkout return, and issued no POST.
  The old storefront reset route and auth-readiness API still returned 200.
- Admin `dpl_3YQseUnbmD8wUseHD6cwEJKFDJTf` Ready and promoted to
  [the normal Admin site](https://doggy-ent-admin.vercel.app/admin/login).
  The live login showed the empty persistent atomic alert before submission.
  Anonymous login and Blueprint still redirected to Vercel Authentication.
  No live credentials were entered.
- Only frontend fixes were promoted. No Railway deploy, shared migration,
  production payment/order, secrets, Stripe configuration, live send,
  custom-domain redirect or billing changes. Future main-based releases
  must include the two repairs and must not revert the independent Admin
  Blueprint release.

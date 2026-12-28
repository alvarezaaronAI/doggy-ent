# Website QA Run 006: Browser Baseline

Date: 2026-12-04 Pacific. Status: **Completed; two confirmed findings**.
Tested source: `dev-main` `2106f4754b425f6ac7d939f61a7c4bc31ad44d8d`.
Report branch: `test/website-browser-qa`. Resumes the browser lanes of
[run 001](2026-12-02-001-baseline.md). Follow the [QA playbook](../AGENTS.md).

Scope: storefront, account entry, guest checkout before payment, and staff
read journeys. Local loopback fixtures only. No production traffic or
writes, provider calls, real mail, payments, shipments, or deployments.
Repairs, if needed, get a separate scoped change.

## Environment And Commands

- Fresh loopback PostgreSQL 18 successfully applied all 30 migrations.
  The fixture verified the database identity and confirmed it was empty
  before seeding the dummy catalog and campaign.
- `npm --prefix client test`: 1,005 passed. `npm --prefix server test`:
  952 passed. Both ran with isolated environment variables; server
  regression tests used a dummy loopback URL, not the fixture database.
- Commerce guardian: `npm run payments:test`, 512 server and 402 client
  tests passed. `npm run test:payment-safety`, 9 passed. All three suites
  exited 0. Offline results do not re-verify Stripe or live receipts.
- QA lead: Chrome 156.0.8078.80, Playwright, three independent browser
  contexts at 1440, 390 and 320 CSS px. Real Vue, Express and disposable
  PostgreSQL, not intercepted API payloads. Browser blocked all external
  requests (the optional icon CDN was the only attempted external origin).
  Payment creation and order writes were blocked by the browser guard as
  a second layer; the app did not attempt them.
- The test-only PostgreSQL cluster and local API/Vite processes stopped.
  A post-run query counted 30 applied migrations, 0 orders, 0 email
  deliveries and 0 shipments. None of the three test ports still listened,
  and the disposable database directory was removed.

## Journey Results

| Journey | Result | Evidence and limit |
| --- | --- | --- |
| Storefront, search and catalog | Pass | Real API, all three widths. Products loaded, Draft was excluded, and search filtered the actual collection. No catalog edit or publish. |
| Cart variants, quantity and reload | Pass | Selected 18 oz, checked item and subtotal, changed quantity up/down, dismissed the drawer with Escape and reloaded. No order. |
| Guest shipping and server quote | Pass | Incomplete address blocked review. Valid address reviewed and Edit returned focus to the preserved street field. Server quote returned USD 23.98. Payment remained disabled. |
| Promo rejection | Pass | Real server rejected an unknown code; the quoted total did not change. No valid, expired or redemption-limit promo was constructed for this browser run. |
| Checkout sign-in dialog | Pass | Guest email was prefilled; closing by Escape retained the email and selected bag item. No credential submitted in this lane. |
| Campaign, recovery and policy | Pass | Published fixture, missing campaign, unknown route keyboard focus and Privacy worked. Checked Home, checkout, campaign and privacy for horizontal overflow. Not a screen-reader or legal review. |
| Customer signup and sign-in | Pass | Customer-experience agent used Chrome at 1440/390 px, real Better Auth and fresh PostgreSQL. Keyboard signup review, pending customer, explicit verification, rejected credentials, protected return, reload, orders smoke and mobile sign-out passed. |
| Password reset and replay | Fail | Reset and replay rejection passed in a fresh tab. The same-route entry failed; see finding below. Verification and reset messages were captured in memory and never sent. |
| Staff session and Admin reads | Pass | Admin QA agent used the built Admin UI and real local API. Direct API denied without gateway (403); no session returned 401. Staff sign-in returned to the requested order and survived refresh; logout revoked the session. All 16 protected views rendered at 1440/390 px without horizontal overflow. |
| Admin loading and recovery | Pass | Orders showed loading, empty and non-JSON failure states and recovered on refresh. Keyboard skip link and narrow navigation passed. Template sample preview and Blueprint were read-only smoke checks. |
| Staff sign-in error feedback | Fail | Wrong credentials are rejected and visually explained; the error lacks an accessibility announcement or focus target. See finding below. |
| Commerce and payment regression | Pass | Guarded offline tests, not Stripe or browser payment confirmation. |
| Offline security preflight | Pass | Security responder: 10 passing inventory tests and successful guarded check. Six enumerated env paths absent, ignored and untracked; no env contents read. Not a scan of deployed configuration, Git history or all possible local env files. |
| Hosted, real-device and provider lanes | Not run | No live site, production data, Stripe, email, tracking or fulfillment verification was authorized. |

Account lane: 204 client and 293 server automated tests passed (exit 0);
22 browser checks passed and one failed. Its independent fixture applied
all 30 migrations and was stopped and removed. End-to-end checkout
verification return, full account CRUD and ownership browser checks remain
outstanding. The guest dialog close test above does not cover verification
and sign-in from checkout.

Admin lane: 376 client and 168 server Admin tests, seven gateway tests and
Admin/server builds passed. Same-source local fixtures used a fresh database
and blocked all browser provider traffic. No Admin CRUD, Publish, sends,
refunds or tracking sync. Temporary services and database were removed.

## Confirmed Findings

**QA-006-ACCOUNT-01 (Medium): Password reset fails on same-route entry.**

1. In a disposable account, request a reset, capturing the valid unused link
   in the test inbox. Open `/account/reset-password` without a link first.
2. Open the captured link in that same tab, so only the reset URL fragment
   changes. Expected: the new-password form appears and the fragment is
   removed. Actual: the stale missing-link notice remains and the fragment
   stays in the address bar. The same link works in a fresh tab.
3. Source: [AccountResetPasswordView.vue](../../../client/src/domains/account/views/AccountResetPasswordView.vue#L14)
   reads reset proof at setup and strips the URL on mount. The reused Vue
   route does not repeat either action on a fragment-only navigation.

Repair owner: customer experience. Retest new tab, existing reset tab,
fragment/query cleanup without exposing the token, single-use reset, old
password rejection and revocation of old sessions. Preserve only safe
return destinations. Do not send a real email in the regression.

**QA-006-ADMIN-01 (Low): Staff sign-in error lacks an accessible announcement.**

1. In isolated Admin, type an incorrect password and submit with Enter.
   Expected: the failure is announced without requiring visual inspection.
   Actual: 401 and a visible error, but focus stays in the password field
   and the error is not a live region or connected to the form field.
2. Source: [AdminLoginView.vue](../../../client/src/domains/admin/views/AdminLoginView.vue#L36).
   The DOM behavior was verified; actual screen-reader speech was not tested.

Repair owner: Admin UX. Retest wrong-password submission by keyboard and
with a screen reader, error clearing on successful retry, and the original
protected return path. Do not change authentication behavior.

## Handoff

Resume launch QA from the merged `dev-main` after confirming its exact
SHA. First repair QA-006-ACCOUNT-01 on a dedicated fix branch and rerun the
browser sequence above; QA-006-ADMIN-01 is a separate accessibility repair.
Keep Blueprint unchanged. Do not infer payment acceptance from a
quoted total: the remaining external gate is a persistent isolated
Sandbox environment for a completed order, recovery after interruption,
and verified refund reconciliation. Keep hosted changes, provider actions,
and real-device/live acceptance out of a report-only PR.

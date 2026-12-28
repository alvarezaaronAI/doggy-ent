# QA 015: Admin accounts

2026-12-21, feat/admin-accounts from 05768ce. Tested implementation
af634d242a63deb883383103ef4d4e32ec232005; subsequent report commit is documentation only.
Git steward reviewed the baseline, commerce guardian reviewed access rules,
customer experience covered role isolation, QA engineer covered gateway/routes,
Blueprint worker covered navigation and maps. Lead ran the full suites and
browser journeys. No production or provider access.

## Evidence

Local Chrome 156.0.8078.80, Playwright, built admin bundle, local gateway plan,
Express and two disposable PostgreSQL databases on a private Unix socket.
Synthetic users, two isolated browser contexts, no outbound browser requests
or live sends. Local database stopped after testing.

| Journey | Result | Owner and evidence |
| --- | --- | --- |
| Navigation and directory | Pass | Lead: login return, expand, refresh, desktop 1360x960 and 390x844 width, no overflow. |
| Password confirmation and issuance | Pass | Lead: Enter/Escape focus return, wrong password denied, one-time code removed on close, no new user until claim. |
| Account creation and equal access | Pass | Lead: second browser chose its own password, signed in, saw both accounts, issued an invite. First session remained valid. |
| Cancel, expire, replay and race | Pass | QA/lead: cancellation rejected on use, stale cancellation rejected after reissue, simultaneous claims left one credential and event, late failure rolled back. |
| Staff/customer isolation | Pass | Customer experience: staff rejected by customer session, account actions and password reset; existing customer collisions never promoted. |
| Offboarding | Pass | Lead: fixture-only deactivation and session removal denied that admin, not the other. Hosting removal not tested. |
| Blueprint and API | Pass | QA/Blueprint: protected navigation, map coverage, method/Origin restrictions, no-store and missing gateway denial. |
| Hosted access and real staff sign-in | Not run | Release operator: needs approved release, hosting access and approved recipient. No hosted data, billing, sends or deployment changes. |

Commands exited 0: npm --prefix client test (1096), npm --prefix admin test
(18), npm --prefix server test (1020, 5 unrelated planner tests skipped) with
ADMIN_ACCOUNTS_FIXTURE_URL for the dedicated local admin_accounts_fixture.
Prisma migrate deploy only on disposable databases. Server and Admin npm builds,
client build:storefront, sync-blueprint-services.mjs, sync-content-studio.mjs
and git diff --check passed. Admin build retains a Blueprint chunk-size warning.
Initial browser harness omitted body length and got a 400. Correcting the
local adapter restored login. The final repeated journey passed.

## Findings

- QA-015-01 (High, fixed): staff credentials could reach the storefront session
  hook without a customer role check. Expected no session; previous hook only
  enforced active status. Customer experience added role gates in
  server/src/domains/auth/services/customerAuth.service.js. Retest with valid
  staff credentials and an existing staff session in customer-pending-signup.test.js.
- QA-015-02 (Low, fixed): at 390px the invitation submit control looked like
  plain text outside the Admin workspace. Reused login styling in
  client/src/domains/admin/components/AdminInvitationForm.vue. Rebuilt and
  confirmed a visible button and successful acceptance.

## Handoff

Next chat: review QA-015-01 and QA-015-02 against the integrated dev-main
revision. Check release scope, origin and staff gateway before an explicitly
approved API and Admin release. Verify an unauthenticated visitor is denied
and an approved recipient can sign in separately. Do not enable public signup,
grant hosting roles, change shared data, send mail or deploy unrelated migrations.
Source rollback does not revoke real identities or sessions.

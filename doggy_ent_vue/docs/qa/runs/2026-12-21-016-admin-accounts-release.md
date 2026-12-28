# QA 016: Private co-admin release

2026-12-21. Integration 5b634c3 (PR 146). Scoped production sources:
release/admin-accounts-api 651922d3d36b68d52f5aea54d63fe9954676ab97 and
release/admin-accounts-ui 69f4c27d7ed2020b56292d665f0ae1752f8c10cc.
The report branch docs/admin-accounts-release is not the deployed code.
[Release IDs and recovery](../../work-checkpoints/2026-12-21-admin-accounts-release.md).

| Journey | Result | Owner, method and limit |
| --- | --- | --- |
| Staff and customer separation | Pass | Commerce guardian and lead: auth guards reviewed; API suite including staff denial, expiry, race and rollback on disposable PostgreSQL. QA-015-01 retested. |
| Invite and accept | Pass | QA engineer and lead: isolated Chrome 156.0.8078.80 sessions, built UI and local API. Wrong password denied, Escape restored focus, claim succeeded, replay returned 400. Desktop 1360x960 and phone layout 390x844; QA-015-02 retested. |
| Equal access | Pass | Local second admin signed in, viewed the same directory, issued and cancelled an invitation. No real credentials or mail. |
| Blueprint, gateway and Studio | Pass | Lead: release-matched service inventory, routes and 789 Studio placements. Not a Studio upload test. |
| Production safety | Pass | Release operator and lead: reviewed scoped baselines. Read-only checks before and after API release matched 30 migrations and five auth tables. No pending migration. |
| Live endpoints | Pass | Lead: API health, products and storefront 200; direct accounts and Studio 403 no-store. Anonymous Admin page, claim and gateway requests redirected to protection. Owner browser loaded the directory with Invite admin enabled. |
| Website viewer | Pass | Lead: Vercel Share on the permanent Admin URL listed the approved address under People with access after Invite. Restricted setting retained. Not proof of inbox receipt or partner sign-in. |
| Partner's own device and live admin creation | Not run | Owner and recipient handle the live store invitation and claim. No staff record created by this run. |
| Payments, fulfillment, customer journeys | Not run | Not part of this release. No checkout, customer mail, payment or shipping actions. |

## Checks and findings

Final npm ci for server, client and admin, server and Admin builds, and
npm test in server (990), client (908) and admin (15) exited 0. Server tests
used ADMIN_ACCOUNTS_FIXTURE_URL on a disposable private socket. Both
sync-blueprint-services.mjs and sync-content-studio.mjs exited 0. Existing
bundle size warning remains. Local test database stopped. Hosted checks
used the existing targets only. No hosting plan, repository permissions,
storefront deployment or database schema changes.

QA-016-01 (Low, fixed on release refs): the first client run reproduced four
Blueprint failures from QA 013. The older hosted client inventory did not
match the deployed API and route lists. Lead aligned the offline server
references and regenerated the inventory, adjusted tier2/admin coverage
expectations and checked the new accounts map. Retest: npm --prefix client
test and both inventory checks passed on the exact UI release. Server files
were not uploaded to Vercel.

## Next chat

Start from updated dev-main, check the two release refs above and read the
checkpoint before any further deploy. Confirm the designated viewer reaches
private sign-in and, after the owner issues the separate store code, can
sign in with their own password and see Operations > Admin accounts. Record
outcomes only. Do not collect codes, create another invitation, grant team
access, relax protection, upgrade hosting or roll out unrelated changes.

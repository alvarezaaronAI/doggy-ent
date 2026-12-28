# Website QA Run 007: Auth Feedback And Sandbox Order

Date: 2026-12-04 Pacific. Source: `fix/account-recovery-admin-feedback`
on `dev-main` `c56a0ff`. Retests the findings from
[run 006](2026-12-04-006-website-browser.md).
See the [deployment checkpoint](../../work-checkpoints/2026-12-04-auth-feedback-release.md)
for release IDs and rollback instructions.

| Journey | Result | Evidence |
| --- | --- | --- |
| QA-006-ACCOUNT-01 | Fixed and retested | Independent customer-experience agent: Chrome 390/1440 px, Vue, Express, Better Auth and disposable PostgreSQL. Same-tab fragment, fresh and legacy links, URL cleanup, safe checkout return, invalid/expired/replayed link rejection, old-password rejection and revocation of two sessions. Twelve browser checks, 34 focused client and five server tests passed. Mail captured in memory. |
| QA-006-ADMIN-01 | Fixed and retested | Independent QA engineer: Chrome 1440/390/320 px, real local staff session, keyboard 401, alert added to the accessibility tree, focus retained, clean retry, protected return and session reload/logout. Seven gateway tests passed. Physical screen-reader speech was not tested. |
| Scoped release builds | Pass | Built storefront from the previous live storefront and Admin from the previous live Admin. Tested each compiled app at 1440/390 px with isolated API fixtures. No new backend modules, account configuration, or provider behavior. |
| Sandbox guest order and full refund | Pass | One USD 13.99 guest test-card checkout in Chase and Evie Sandbox. Stripe and the order matched; stock went 5 to 4. Finalization replay and receipt reload preserved one order and one decrement. Stripe confirmed a full USD 13.99 refund. Two locally signed replays of the exact Sandbox refund event produced Refunded in the authenticated Admin order API without a manual Sync; fulfillment and inventory did not change. No emails or shipments. |

No routine checkout/payment code changed in the repair. Retest and Sandbox
fixtures are not a launch decision, live webhook proof, device wallet QA,
or permission for a production backend deployment. The Sandbox event was
retrieved from Stripe and signed only for local replay. This run did not
configure a hosted destination or repeat Stripe's automatic retry test.
Disposable PostgreSQL and test services were removed; the one paid and
refunded test record remains in Stripe Sandbox.

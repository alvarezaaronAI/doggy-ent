# QA 013: Content Studio release and wallet readiness

Release verification by lead directly; delegated review could not run.
Evidence: [deployment checkpoint](../../work-checkpoints/2026-12-16-studio-release-wallet-qa.md).
[QA 011](2026-12-15-011-content-studio.md) covers isolated staff and partner uploads.

| Scope | Result | Evidence |
| --- | --- | --- |
| API | Pass | Scoped build, 959 tests. Health and products 200. Direct Studio paths denied, no-store. |
| Admin | Pass with known baseline failures | Admin build, 8 gateway tests and 789-slot check passed. Client tiers: 11, 875, 6 passed; four Blueprint coverage assertions failed, also reproduced on 3b96cec without Studio. Use dev-main for complete service inventory. |
| Admin URL | Pass | Staging and promoted site returned same entry asset with partner and staff routes. Without viewer access both pages redirect to Vercel. With hosting access but no shop credentials both APIs returned JSON 401 with no-store. No remote upload, invitation, review or publish. |
| Public shop | Pass | Same deployment, canonical Google readiness and checkout enabled in test mode. Exact Stripe test domain active for both wallets; default configuration both on and available. |
| Integration tests | Pass | On 9255c5c, Prisma generation, 375 checkout/payment/server and 301 checkout/Admin/client tests passed including Blueprint inventory and refund projection. |
| Native orders | Pending | No Apple Pay or Google Pay charges in the past week's test sample. No order, refund, paid service, customer email or payment change initiated. |

Next: on isolated checkout with the signed test webhook and financial-sync
schema, approve one wallet order per device. Verify amount and method, then
refund the exact test charge and check Admin changes without Sync. Recheck
native merchant label and event retries. Do not use the public shop to
demonstrate automatic refund reconciliation: its database excludes that change.

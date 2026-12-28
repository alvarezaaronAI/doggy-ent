# QA 011: Partner Content Studio and wallet deployment check

Feature branch `feat/partner-content-studio`, integration base `d16db39`.
Lead: local browser/DB and end-to-end acceptance. Customer experience: content
inventory. Commerce guardian: access review. Release operator: public read-only
checkout check. Git steward: source/hosting boundaries. No shared data writes.

| Journey | Result | Evidence and boundary |
| --- | --- | --- |
| Public wallet status | Pass | Existing shop and test key match. Both methods enabled. Registered the exact apex in the named Stripe Sandbox only; read back active Apple Pay and Google Pay, live mode false. |
| Wallet order and automatic refund | Blocked | Still need one native approval per method and direct Stripe refund evidence on isolated orders. No live activation or charge. |
| Admin and partner | Pass | Disposable PostgreSQL, local Chrome via Playwright, real admin session and separate partner browser. Admin requires a staff session. Partner code cannot read orders or approve. |
| Partial delivery | Pass | Upload one raster, request changes, resubmit, approve, reject partner overwrite, separately submit text, reject stale revision, revoke code. No public media, storefront publication or order created. |
| Hosted partner | Not run | Needs approved production migration, scoped release and protected site viewer acceptance with the intended collaborator. |

QA-011-01 (medium, client): opening the Brand marks upload panel expanded the
desktop scroll area by 408 px. Constrained the file picker to its label. Regression:
open the same editor at 1380 and 390 px, check scroll width and broken assets. Passed.

QA-011-02 (medium, server): the invitation issue budget could prevent revocation.
The revoke endpoint now has a separate staff-authenticated budget. Verify that the
21st issuance is blocked while revocation still succeeds.

## Final local results

- Client tests: 1,078 passed. Admin gateway: 11 passed. Server: 986 passed,
  five skipped. The separate issuance/revocation regression passed.
- Combined client, storefront-only, Admin and server builds passed. Existing
  large Blueprint chunk warning. No Studio route in storefront-only assets.
- Client catalog and Blueprint service inventories checked. Prisma client
  generated; 33 migrations applied on disposable PostgreSQL, status current.
- All 38 references inspected in Chrome at 1360, 390 and 320 px. No horizontal
  document overflow, broken images or page exceptions. Checked shared artwork,
  file size guidance and an independent staff and partner browser session.
- Next: get the [release prerequisites](../../work-checkpoints/2026-12-15-partner-content-studio.md)
  met before hosted partner acceptance. No real credentials or test codes in
  this report; no production staff or customer login required for local QA.

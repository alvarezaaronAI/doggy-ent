# QA Run 002: System Blueprint

- Window: December 2 to 3, 2026 Pacific. Scope: protected Admin and storefront to
  order on `feat/admin-system-blueprint` from `39772b4`. Browser: Chromium
  desktop and mobile viewport emulation. Existing migration history was applied
  to a freshly created loopback-only fixture DB.
- QA: main lead owned the browser and fixtures; `qa_engineer` inspected build
  and Admin access, `commerce_guardian` verified edges/payment boundaries and
  ran the offline commerce suite, `git_steward` checked hosting and publication.
- No cloud or shared-data mutation, real payment/account/customer email,
  shipment, new permissions, or production polling through the Blueprint.

## Outcomes

| Journey | Result | Evidence and limits |
| --- | --- | --- |
| File paths, types, arrows, scenario stops | Pass | Draft 2020-12 validation, source existence and graph tests; commerce source review. 19 nodes, seven replays, recovery-enabled only for purchases. |
| Protected route and history | Pass | Anonymous route redirects to staff login; direct unauthenticated request 403, gateway without staff session 401. Authorized same-origin Admin signed in with disposable staff. |
| Interactive replays | Pass | All seven ran in the real Admin. WebGL wires and marker visibly changed pixels; pause held them still, orbit repositioned labels, keyboard focus returned to Restart on completion, no API requests were made. SVG fallback ran with WebGL disabled. |
| Layout and source inspector | Pass | Chromium at 1440, 1024, 390 and 320 CSS px; no graph clipping, overlap or horizontal overflow. Clicked actual Vue and Express nodes. Safari and physical devices not tested. |
| Local incident capture | Pass | Healthy quote 200; isolated deliberately unavailable quote returned real 503 before provider calls and persisted one case. Admin rendered the red node and HTTP/timestamp history, resolved it without removing the case, then a repeated signal reopened the same case with a higher count. Repeat invoked the same reporter in the fixture. |
| Shopper bag to quote | Pass | Actual local storefront added a sellable dummy variant and retained it into guest checkout. Valid quote success and unavailable quote tested over real HTTP. Payments were off in the browser fixture. |
| Recovery and finalization | Pass | `node scripts/payment-tests.mjs` and runner guards passed in commerce QA on the base. Postgres verifier on task source passed disposable migrations, concurrent claims, one stock deduction and order/attribution/receipt dedup, rollback and lost-commit replay. Fake paid attempts only. |
| Production exclusion | Pass | Combined, storefront and standalone Admin client builds eventually emitted no route or Blueprint/Three.js chunk; build contract tests reject a leak. Hosted private Admin not provisioned or tested. |
| Actual Sandbox purchase / fulfillment / other maps | Not run | No provider transactions were authorized for this pass; account, shipping, refund and remaining service maps are not implemented. |

## Commands

- `npm test`: client 875 passed (11/858/6); server 952 passed (62/884/6).
- `npm run build`: server and combined client passed. Client
  `build:admin` and `build:storefront` passed. Emitted JS/CSS scan found no
  private Blueprint or Three renderer in deployable builds.
- `node server/scripts/verify-checkout-recovery.mjs` from an isolated copy
  bound to loopback only: all stages passed, generated DB removed.
- `git diff --check` and targeted Markdown link/fence checks.
- Dependency audit was unchanged against `39772b4`: the same three existing
  client tooling advisories (Vitest/mocker and cross-spawn), no new advisory
  attributed to this feature.
- Stopped the isolated browser, frontend, API and PostgreSQL processes after
  testing. The browser fixture finished with zero customers, orders,
  deliveries or shipments.

## Findings And Retests

- **QA-002-01 High, fixed:** A conditional route hid the page but still emitted
  private files and Three.js in Admin/combined builds. Replaced it with a
  dev-only resolver, an empty deployable route module and a fail-closed bundle
  check. Rebuilt and scanned artifacts.
- **QA-002-02 Medium, fixed:** The Admin nav regression assumed 13 entries in
  every environment. Preserved 13 base entries and verified the dev-only 14th.
- **QA-002-03 Medium, fixed:** The global reduced-motion hover rule removed the
  node's positional transform during clicks. Moved geometry to a non-button
  wrapper. Retested clicking an observed node after an orbited reduced-motion
  replay; keyboard completion keeps focus and monitoring has a distinct icon
  and accessible label.
- **QA-002-04 Low, fixed:** An interrupted replay lost its red wire once done.
  Kept the failed step's wire and node highlighted until changing the replay.

## Next Chat

> Continue from reviewed dev-main. Build the route/service coverage inventory
> and then the account / Better Auth / email flow using the same schema.
> Verify a second graph and additive diagnostics locally, then propose a
> genuinely isolated hosted Admin, API and database. Do not attach historical
> previews that point to production. Keep live capture, customer tracking,
> shared migrations, provider sends and production publication out of scope.

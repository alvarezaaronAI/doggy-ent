# QA Run 005: System Blueprint Coverage

## Scope

- Integration task `feat/blueprint-complete-coverage`, from `dev-main` `241ea61`.
- Admin-only candidate `release/blueprint-complete-coverage` at `426f499`.
- Sources: [System Blueprint architecture](../../architecture/system-blueprint.md)
  and [release checkpoint](../../work-checkpoints/2026-12-03-blueprint-complete-coverage.md).
- Test data: loopback browser fixtures with a synthetic staff session and
  external traffic blocked. No live account, email, refund, payment,
  fulfillment, migration or customer tracking was exercised.

## Passed

| Check | Result |
| --- | --- |
| `npm --prefix client test` | 1,005 passed (84 files), including real route counts, service and integration coverage, JSON Schema, paths, geometry and replay stops |
| Client build, Admin build, storefront build and standalone simulation build | Passed; combined/storefront artifacts exclude Blueprint |
| `node client/scripts/sync-blueprint-services.mjs` | Committed inventory matches project source |
| Release `npm --prefix admin test` | 7 gateway tests passed, including fail-closed behavior |
| Release artifact browser replay at 1440 px and 390 px | 18 maps and 117 replays at each size; 23 modeled failure stops each. Orbit changed the rendered scene and neither viewport overflowed horizontally |
| Admin workspace browser entry | Same-tab Operations link, direct navigation, refresh and signed-out redirect passed; no Observed issues control and no replay API traffic |
| Coverage view | 44/44 routes, 44/44 services and 12/12 integrations mapped |
| Release scope and archive dry run | Exact Admin project root; no env files, Git metadata or dependencies in archive; no change to server, gateway runtime or package locks |

## Follow-up

- A fresh signed-in walkthrough on the live Admin domain is separate from the
  browser fixture. See the release checkpoint for live alias and protection.
- Simulations describe source, not current provider configuration. Live incident
  history and customer usage instrumentation remain out of scope.
- Install-time audits reported existing Vitest-related advisories and
  Windows-only advisories for transitive `cross-spawn`. No lockfiles changed;
  track these in dependency maintenance. No test uses an external provider.

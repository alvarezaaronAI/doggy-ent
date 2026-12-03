# Blueprint Storefront Startup

- Target: `feat/blueprint-storefront-startup` from synced `dev-main` at `2791b8d`. Preserve the separate dirty email worktree.
- Scope: map the first Home/catalog load and Giving detail, add fictional replays, and keep coverage tied to actual routes.
- Release: only a protected, static Preview on the existing Admin Vercel project. No promotion, production API, provider requests, database work, or paid changes. The normal Admin and storefront bundles must still exclude Blueprint.
- QA baseline: 106 scoped client and 17 scoped server tests passed on the starting revision. Verify the new maps, static asset boundary, and desktop/mobile playback before publishing.

## Implementation

Home startup and Giving detail are implemented with eleven new replays and
recorded source paths. The route, service and integration inventory is
unchanged apart from new map links and a mapped/unmapped tally.

The static Preview reuses the actual Vue Blueprint with an isolated runtime
and a coverage snapshot built from the router's metadata. Its CSP denies
network connections. Normal builds keep their existing Blueprint exclusion.

## Hosting Decision

Confirmed exact existing Admin project and all-deployments Vercel
Authentication. The Vercel CLI reports the team is on Hobby; the official
[Vercel terms](https://vercel.com/legal/terms) restrict Hobby use.
Holding the commercial Admin Preview upload pending an eligible plan.
No cloud change was requested on Railway, and no paid change was made.

## Verification

See [QA run 004](../qa/runs/2026-12-03-004-blueprint-storefront-startup.md).
All 24 replays passed at 1440 and 390 px with no application API calls.
At 360 px, the 2D fallback showed the correct red nodes and wires.
Local review is on loopback only; the temporary listener is bounded to this
session. No production deploy, account activity, migration or provider test.

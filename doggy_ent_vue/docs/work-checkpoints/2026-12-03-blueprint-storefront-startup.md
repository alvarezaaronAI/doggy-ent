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
The initial upload was held while the scope was clarified. The owner then
explicitly approved a prelaunch simulation on the existing project without
upgrading. No commercial storefront or Admin release was authorized.

## Verification

See [QA run 004](../qa/runs/2026-12-03-004-blueprint-storefront-startup.md).
All 24 replays passed at 1440 and 390 px with no application API calls.
At 360 px, the 2D fallback showed the correct red nodes and wires.
Local review used a temporary loopback listener. No production deploy,
account activity, migration or provider test.

## Hosted Preview

- Source: merged `dev-main` commit `1f4c973` ([PR #102](https://github.com/alvarezaaronAI/doggy-ent/pull/102)).
- Built locally with `npm run build:blueprint-preview`; digest matched QA run 004.
  Vercel dry-run listed seven files (static assets and routing only).
- Uploaded prebuilt to the existing `doggy-ent-admin` project with
  `--environment=preview`. [Deployment](https://vercel.com/alvarezaaronais-projects/doggy-ent-admin/9hFcDoef7drhJX4hpxXiPjgooeBG)
  is Ready with Vercel Authentication and no production URL.
- [Open Blueprint Preview](https://doggy-ent-admin-98keaqm3k-alvarezaaronais-projects.vercel.app/admin/system-blueprint).
  A signed-out request redirects. In the signed-in ChatGPT browser, the
  3D first-visit replay completed and Coverage showed 7 mapped routes.
- The stable Admin alias still resolves to the previous Ready deployment,
  `dpl_HPLudehmgUuhJtbLpAHNCVDPdTbd`. No plan upgrade, alias change,
  auth change, runtime API, database or provider connection.

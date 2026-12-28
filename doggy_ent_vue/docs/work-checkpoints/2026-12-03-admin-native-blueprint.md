# Native Admin Blueprint

- Owner requested the actual Blueprint inside the normal Admin workspace.
  Replace the external Operations link with the authenticated Admin route
  at `/admin/system-blueprint`. The hosted build is simulation-only.
- Integration: `fix/admin-native-blueprint` from `dev-main` `bfc4694`.
  Release base: current live Admin-only `release/admin-blueprint-link` at
  `47d491d` (deployment `dpl_9oCzS4n9LzMoHhGi9QuKVGetyvhq`).
- Keep storefront/combined production bundles free of the Blueprint.
  No change to payment, gateway authorization, database, or telemetry.
- Verify staff-only routing, same-tab navigation, 3D playback, coverage,
  and isolated production artifacts before assigning the normal Admin URL.

## Verification And Release

- Integration: all 906 client tests passed, including 87 focused Blueprint,
  surface, routing and workspace tests. Combined, storefront, Admin and
  standalone Preview builds passed. Only dedicated Admin includes the native
  simulation route and view. The local incident reader is not bundled.
- Scoped release source: `release/admin-native-blueprint` at `d9f3df1`.
  Same 87 focused tests and Admin build passed against the exact live
  baseline plus the ported Blueprint files. Coverage inventory was
  generated from that release source. No server code, gateway or DB changes.
- Chromium fixture at 1440 and 390 px: signed-out direct access redirects;
  staff navigation opens the same tab and stays active on reload. All 24
  replays and Coverage passed, with 3D orbit rendering and no replay API
  requests. Observed Issues is not offered in the hosted mode.
- [Ready deployment](https://vercel.com/alvarezaaronais-projects/doggy-ent-admin/8uoETYXe8mm3vaZUiBMHNB6m6iuD)
  `dpl_8uoETYXe8mm3vaZUiBMHNB6m6iuD` was assigned to
  [the normal Admin URL](https://doggy-ent-admin.vercel.app/admin/system-blueprint).
  Live anonymous access is still redirected by Vercel Authentication.
  Signed-in rendering was verified in the release fixture, not the live
  staff session.
- No storefront deployment, provider changes, live data collection or
  plan upgrade. Rollback target, if authorized: prior Admin deployment
  `dpl_9oCzS4n9LzMoHhGi9QuKVGetyvhq`; it restores the earlier menu link.

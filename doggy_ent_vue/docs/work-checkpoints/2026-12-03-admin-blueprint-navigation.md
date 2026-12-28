# Admin Blueprint Navigation

Owner approved adding System Blueprint to the regular Admin Operations menu,
simulation-only for now. The link opens the existing Vercel-authenticated
Preview in a new tab. Local development still uses the local Blueprint route.
No monitoring, telemetry, credentials, database, or provider changes.

- Integration branch: `feat/admin-blueprint-link` from `dev-main` `d15310d`.
- Live Admin baseline: Vercel `dpl_HPLudehmgUuhJtbLpAHNCVDPdTbd`, source
  `main` `86b4fed`. Release only the equivalent menu change over that
  baseline; do not promote the static Preview or merge unrelated work to
  `main`. Keep the existing protection and gateway.

## Verification And Release

- Integration: 906 client tests, including 46 focused tests. Admin and
  storefront builds passed; the storefront artifact does not contain the link.
- Release source: `release/admin-blueprint-link` at `47d491d`, with only
  the menu, icon, targeted test, and Git deployment guards over `86b4fed`.
  The release snapshot passed 43 focused tests and the Admin build.
- Browser fixtures at 1440 and 390 px confirmed signed-out users cannot
  reach the menu. With a staff session fixture, the link opened the exact
  protected Preview in a new tab and the regular Admin links kept working.
- Staged and promoted only [the Admin deployment](https://vercel.com/alvarezaaronais-projects/doggy-ent-admin/9oCzS4n9LzMoHhGi9QuKVGetyvhq).
  The normal [Admin URL](https://doggy-ent-admin.vercel.app/admin) now points
  to `dpl_9oCzS4n9LzMoHhGi9QuKVGetyvhq`, Ready. An anonymous request still
  redirects to the Vercel gate. The exact hosted menu was not exercised with
  a live staff session; authenticated menu behavior was verified in fixtures.
- No storefront deployment, `main` change, gateway implementation change,
  plan upgrade, or data tracking. The equivalent source change is intended
  to carry forward through the next normal release from `dev-main`.
- Rollback target, if authorized: Admin-only prior deployment
  `dpl_HPLudehmgUuhJtbLpAHNCVDPdTbd`; do not promote the standalone simulator.

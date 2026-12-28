# QA Run 004: Storefront Startup Blueprint

`feat/blueprint-storefront-startup` starts from `dev-main` `2791b8d`.
QA lead verified the feature worktree and the local static bundle; the
storefront QA agent checked source behavior and isolated route/catalog cases.
The release agent checked the existing Vercel project and protection.

| Journey | Result | Evidence and limit |
| --- | --- | --- |
| Home startup, catalog, Giving order | Pass | 106 scoped client and 17 scoped server tests on the baseline; source inspection and new map contract cases. No live catalog request. |
| Simulate, inspect, orbit and browse coverage | Pass | Chromium 156, 1440 and 390 px; all 24 scenarios completed or stopped across both sizes. Reduced-motion steps, 3D rendering, orbit, red failure nodes, exact file paths, and map selection from coverage. At 360 px with WebGL disabled, both startup errors still highlight the right widget and wire. No overlap or application API calls. |
| Isolated build boundaries | Pass | Preview build contains only HTML, JS, CSS, SVG and static routing; CSP denies runtime connections and local `/api/products` returns 404. Normal Admin and storefront builds pass and do not contain Blueprint. |
| Hosted protection and render (initial) | Blocked | Upload held while intended use and hosting plan were clarified. See hosted follow-up below. |
| Live incident reporting, real devices, orders and providers | Not run | Static Preview cannot read incident history. No test or production data, provider activity or API traffic was needed. |

Commands: focused Blueprint Vitest suite (66 passed); `npm test` in client
(906 passed); `npm run build:blueprint-preview`, `npm run build:storefront`
and `npm run build:admin` with a synthetic storefront origin (all exit 0).
Standalone browser initial checks hit an ambiguous test locator and a missing
favicon; the retest used the role-specific locator and a bundled local favicon.
No server or Prisma code changed. Bundle SHA-256 over sorted paths and
contents: `4c6d1a934bc79e96a708b3daec7ac593e88df45e48bd4ca72f845fbbb5cb4dd0`.

## Hosted Follow-Up

After owner approval for a prelaunch simulation, deployed the same artifact
digest from merged `dev-main` `1f4c973`. Signed-out redirect and signed-in
3D playback and Coverage passed. The production Admin alias target was
unchanged. This was a hosted smoke test, not a rerun of every browser scenario
or a production/provider test. See the
[checkpoint](../../work-checkpoints/2026-12-03-blueprint-storefront-startup.md#hosted-preview).

## Findings And Handoff

Independent feature review found out-of-order catalog failure playback,
overlapping narrow-screen paths and a Giving error pointing to its success
widget. Fixed and retested with ordered replay assertions, geometry checks
at 360 and 900 px, and both the 3D and 2D browser paths.

- **QA-004-01, Medium:** Hold the public catalog response with a fixture;
  Home does not request Giving until the catalog settles. Expected independent
  presentation still loads, but giving waits on the catalog transport.
  See `HomeView.vue` mount. Storefront owner: decide whether Giving should
  start in parallel and retest with a held/rejected product response.
- **QA-004-02, Low:** A successful catalog HTTP response without the expected
  array shape is normalized to an empty list. It can show the same copy as
  truly empty data, rather than a failed request with retry. See
  `products.api.js`. Catalog owner: add malformed-success fixture if changing
  the public API constraint.

> Continue from current `dev-main`. Use Coverage > Not mapped to pick password
> reset, account/dashboard, Admin order/refund, shipping or another uncovered
> route. Verify the real code paths, keep fixture replays offline, and append
> a new QA report. Do not connect the static Preview to production or promote
> it. Confirm hosting eligibility before any Vercel upload; do not upgrade or
> add paid services without the owner's approval.

# QA Run 003: Blueprint Coverage And Account Email

- Source: `feat/blueprint-coverage-email` from `fda0eda`; the reviewed
  implementation and report are published together. Hosted CI verifies the
  exact feature revision.
- Participants: parent QA lead for local browser and fixtures; account QA
  for auth/email control flow; Admin QA for coverage and build isolation;
  release and Git stewards for read-only deployment and publication gates.
- Loopback-only Vite, Express and disposable PostgreSQL; all 30 existing
  migrations applied to the empty fixture. No real customers, messages,
  provider transactions or hosted configuration changes.

## Results

| Journey | Result | Evidence |
| --- | --- | --- |
| Review existing map before changes | Pass (local) | Opened the exact `fda0eda` Admin in ChatGPT's browser with a disposable staff account and database, separate from the task worktree. |
| Coverage inventory | Pass | 43 named pages, 44 service modules and 12 integrations. Vue Router and disk-backed contracts match. Chromium tested search, mapped/unmapped filters, map linking and retained filters. |
| Account verification map | Pass (replay) | Six scenarios passed in Chromium: signup/verify, unavailable sender, unconfirmed send, expired link, resend, and explicit sign-in/checkout return. Exact Vue paths and keyboard focus checked. No replay or inventory API requests. |
| Responsive Admin | Pass (emulated) | Active WebGL, orbit, and no clipped/overlapping nodes or horizontal overflow at 1440, 1024, 390 and 320 CSS px. Physical devices and Safari not run. |
| Issue separation | Pass | Real quote 503 recorded in the fixture remains visible on the checkout map and never highlights the account map. No new auth/email diagnostics. |
| Account behavior regressions | Pass (offline) | Account QA: 158 scoped client and 54 server tests on base, including real loopback Better Auth with mocked delivery, pending without a session, reusable forms, and browser-draft binding guards. No auth implementation changed. |
| Production build boundary | Pass | Combined, storefront and Admin builds omit the private route, manifest/source paths and renderer. A forced private entry fails the bundle check. |
| Hosted full-stack deployment and actual inbox delivery | Blocked / Not run | No protected hosted target has a verified isolated API/database. Historical previews are unsafe for this review. No live mail requested or sent. |

## Commands And Review

- `npm test` from client: 888 passed (11/871/6). Final focused
  Blueprint/coverage/build-boundary retest: 48 passed.
- `node client/scripts/sync-blueprint-services.mjs --check`: inventory
  matches source. Combined and split client builds, and artifact checks,
  passed. No migrations or app runtime configuration changed in Git.
- **QA-003-01 Medium, fixed:** Draft storage occurs only after pending
  signup. Verification proof is a signed fragment with an email claim, not
  a bag or shipping payload. Corrected both descriptions and reran schema,
  graph and browser scenarios.
- **QA-003-02 Low, fixed:** The hosted customer API gateway was missing from
  integration coverage. Added its source path and explicit account-map link
  and validated the entry.
- **QA-003-03 Low, mitigated:** The CSS scanner emitted an unnecessary
  Blueprint-only grid utility in early production builds. Reused the
  standard two-column utility. Generic shared CSS is not an auth boundary;
  the private route, map data and Three.js are excluded at build time.

## Next Chat

> Start with the latest synchronized dev-main. Keep the inventory check when
> adding service files. Map password reset or shipping next and add targeted
> diagnostics only under a separate scope. Do not attach the Blueprint to the
> existing production gateway or enable live email. A hosted review needs a
> protected and isolated target, or an explicitly simulation-only artifact.

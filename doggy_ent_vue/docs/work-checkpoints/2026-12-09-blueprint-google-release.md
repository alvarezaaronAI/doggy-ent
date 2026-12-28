# Policy And Google Blueprint

## Scope

- Update the existing Google sign-in and Shop information maps, coverage
  links and replay assertions. Retain the existing 3D canvas.
- Show where policies are read, where Vercel hands off to Railway, and where
  an OAuth callback is rejected if the hosts disagree on the active mode.
- December 9 evidence: Privacy and preview Terms went live, Google Cloud
  linked them, and Google sign-in remained off. Domain verification and
  OAuth publishing are not Blueprint operations.
- Apple sign-in remains deferred. Wallets stay a separate Stripe map.
- Replays make no auth, email, payment, telemetry or database requests.

## Verification And Publication

Task branch: `feat/blueprint-google-release` from `dev-main`. The public
storefront and Railway are outside this release. Target only the protected
Admin project, preserving the existing production staff login and order
receipt draft. Do not deploy the entire integration branch over Admin.

- Local verification: 159 targeted Blueprint tests passed, and client test
  tiers and the simulation-only preview build passed. The Admin build passed
  with the required public `VITE_STOREFRONT_ORIGIN` set.
- In the isolated browser preview the mismatch replay stopped on Railway,
  highlighted the fault in red and showed the real ingress source path.
  Published Privacy ran in the 520 px compact view without page overflow.
  No accounts, orders, or provider settings were changed.
- Independent QA was requested but could not run because of the workspace
  agent credit limit. The primary agent ran the checks above.

## Admin Release

- [PR #126](https://github.com/alvarezaaronAI/doggy-ent/pull/126) merged to
  `dev-main` at `8d414d203f19ac3c3895242a05e87f097c4b7fa4`.
  GitHub Quality client and server passed on task head `1a3d878`
  ([run 48500005892](https://github.com/alvarezaaronAI/doggy-ent/actions/runs/48500005892)).
- Admin candidate `88391e43c53882c45686b04fcf865c4fc8481288` on
  `release/admin-blueprint-google` used the previously deployed Admin
  source `8a833319`. It changed only map data, coverage, schema validation
  metadata and the preview branch guards. The exact Admin build and seven
  gateway tests passed.
- Promoted `dpl_4DeQt9sWDB4xjhbMRgkRnctzffCx` to the existing
  [staff Blueprint](https://doggy-ent-admin.vercel.app/admin/system-blueprint).
  Verified the regular alias serves the new Google and published Privacy
  replays. The staged bundle also contained the Stripe wallet map and the
  previously released receipt draft. Anonymous access still redirects to
  Vercel Authentication.
- Rollback artifact: `dpl_GSLPZ5TehZ3g9w7dq7nxoX1GerrJ`. Storefront,
  Railway, Google settings, deployment protection and customer data
  were not changed. Browser screenshots are isolated local simulations;
  staff login and real Google consent were not exercised by this release.

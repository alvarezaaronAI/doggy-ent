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

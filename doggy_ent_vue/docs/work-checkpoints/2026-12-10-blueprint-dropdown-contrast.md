# Blueprint Dropdown Contrast

- The owner requested the dropdown background and readability only.
  Keep the existing map groups, simulation labels, Coverage and canvas;
  do not implement page-first navigation.
- Only the three selectors in System Blueprint use the shared opaque
  list. Position, map metadata, replay, source paths and protection are
  unchanged. The list supports selection by mouse, tap or keyboard,
  arrows, type-ahead, Home/End, Escape and outside dismissal.
- The isolated Blueprint build and 159 focused tests passed. Browser
  checks passed for keyboard focus/selection, changing maps, running a
  replay and applying a Coverage filter. At 520 px the list remained in
  bounds, scrolled independently and kept the selection visible. The
  compact-layout test is a browser viewport check, not a test on a
  physical iPhone.
- Independent agent QA could not run due to the workspace credit limit.
- Release only the existing protected Admin site from its live baseline,
  not the integration branch as a whole. Storefront, Railway and live
  Google sign-in are outside this change.

## Admin Release

- [PR #130](https://github.com/alvarezaaronAI/doggy-ent/pull/130) merged
  into `dev-main` at `9b858725a63d8b038daf9952d0eb37574ef0af03`.
  All 1,053 client tests passed locally. The exact head passed both
  [GitHub Quality jobs](https://github.com/alvarezaaronAI/doggy-ent/actions/runs/48611169449).
- The Admin-only branch `release/admin-blueprint-dropdown` at `79bbee7`
  applies just the dropdown change and preview guards to the prior Admin
  source `88391e4`. The exact Admin build passed.
- Promoted `dpl_BMAvCnyTSvEcAFaYtqrajn46QGGx` to the existing Admin
  alias. Verified the live Blueprint bundle has the opaque list styles and
  unauthenticated access remains protected. Rollback artifact:
  `dpl_4DeQt9sWDB4xjhbMRgkRnctzffCx`.
- No storefront, Railway, auth, provider, or database change.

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
  integrated iPhone-width test is a browser viewport check, not a test
  on a physical iPhone.
- Independent agent QA could not run due to the workspace credit limit.
- Release only the existing protected Admin site from its live baseline,
  not the integration branch as a whole. Storefront, Railway and live
  Google sign-in are outside this change.

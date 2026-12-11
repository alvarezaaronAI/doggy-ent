# Blueprint Page Wireframes

- Owner correction: preserve the original dark colors and dot grid. Reflect
  the live pages through the position and descriptions of their cards only.
  No images, faux controls, or source filenames in the cards.
- Scope: Coverage > Pages only. Keeps 44 page layouts, component-node
  navigation, related maps and search. No change to dropdowns, other tabs,
  simulations, storefront, Railway or customer data.
- Task branch: `fix/blueprint-preview-palette`. Release from the currently
  active Admin artifact's source; do not deploy the integration branch as a
  storefront or backend release.
- Local checks: 1,057 client tests and the isolated Blueprint build passed.
  Browser checks matched the original frame/card colors and 16 px dot grid,
  confirmed visible descriptions and no image elements or filenames on Home,
  confirmed stacked/side-by-side Checkout with no horizontal overflow, and
  verified both exact node navigation and focus on Related maps.

## Admin Release

- [PR #136](https://github.com/alvarezaaronAI/doggy-ent/pull/136) merged into
  `dev-main` at `74a2f55`. Both [Quality jobs](https://github.com/alvarezaaronAI/doggy-ent/actions/runs/48678526833)
  passed on `7f26377`.
- Admin-only build passed from `release/admin-blueprint-palette` at
  `3b96cec` (based on `d12e2bb`). Promoted
  `dpl_BpbAPxXs7gnmqohMEW99XGF7t1NG` to the regular protected
  [Admin Blueprint](https://doggy-ent-admin.vercel.app/admin/system-blueprint).
- The live alias serves the original dotted styles and image-free card
  markup. Anonymous access still redirects to Vercel Authentication.
  Rollback: `dpl_GjxMJF9NYXDjEuYDxvb2TBU9TNCz`.
- Storefront stayed on `dpl_58u6GH3HthJRSWrTVUKvuNHagAJo`. No backend,
  settings, provider or database changes. Older email worktree untouched.

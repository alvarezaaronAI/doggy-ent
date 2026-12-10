# Blueprint Storefront Previews

Date: 2026-12-10 (Pacific). Task branch: `feat/blueprint-storefront-previews`.

## Scope

- Admin > System Blueprint > Coverage > Pages: 44 grouped page previews. Cards
  use the page layout and local brand imagery, with no visible Vue filenames.
- Home follows the bundled storefront order; optional sections and alternate
  states are separate. Checkout has a stacked or side-by-side summary.
- Mapped cards jump to the exact node; other cards point to the related map
  list. The map inspector still records actual source paths.
- No live components, CMS data, provider traffic, storefront behavior, or
  Railway changes. This is a navigation aid, not a live site or health check.

## Verification And Release

- QA reviewed exact node navigation, hidden source paths, and the visual
  layout. The first pass prompted a clearer related-map fallback and larger
  announcement target.
- `npm --prefix client test`: 1,057 passed. The isolated preview passed its
  build with an explicit allowlist for checked-in artwork.
- Browser smoke: Home art loaded, no source text or overflow in the compact
  frame, Checkout summary stacked on narrow and aligned on wide previews,
  direct node selection and related-map focus worked, filename search matched
  without displaying the filename, and Sign in was centered and inert.
- [PR #134](https://github.com/alvarezaaronAI/doggy-ent/pull/134) merged into
  `dev-main` at `4bc1938`; both [GitHub Quality jobs](https://github.com/alvarezaaronAI/doggy-ent/actions/runs/48624792517)
  passed on the exact feature commit `433575e`.
- The scoped Admin build passed from release branch
  `release/admin-blueprint-previews` at `d12e2bb`, based on `bb7b11f`.
  Promoted `dpl_GjxMJF9NYXDjEuYDxvb2TBU9TNCz` to the standard
  [Admin Blueprint URL](https://doggy-ent-admin.vercel.app/admin/system-blueprint).
- Verified the deployed Coverage bundle and hero image. Anonymous access
  still redirects to Vercel Authentication. Rollback target:
  `dpl_E1BzgJfN6hNzB4MxBpxHyf2PWfbu`.
- Storefront stayed on `dpl_58u6GH3HthJRSWrTVUKvuNHagAJo`.
  Railway, data, provider settings and the original email worktree were untouched.

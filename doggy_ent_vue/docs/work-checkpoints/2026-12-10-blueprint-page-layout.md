# Blueprint Coverage Page Layout

- Scope: reorganize **Coverage > Pages**, not Simulations, the 3D canvas,
  or the other coverage lists. Use the existing opaque picker and palette.
- All 44 routes are still derived from the router inventory. The selected
  page shows source-based widget cards. Search accepts the page, widget
  or actual Vue filename. A mapped card opens its precise existing node;
  a source-only card does not imply an incident or invent a graph node.
- Home uses bundled defaults; Checkout mirrors the right sidebar on wide
  screens and the summary above the form on compact screens. Modal and
  alternate states are separated from the initial page layout.
- The implementation uses no customer records, API requests or provider
  connections. The independent implementation agent supplied and checked
  the 41 secondary route layouts; the primary agent integrated and tested
  the browser, catalogue, Home, Checkout and Order Confirmation.
- Release only the protected Admin project from the current production
  Admin artifact. Do not deploy the integration branch over storefront
  or Railway.
- Local verification: 1,056 client tests, including 162 focused Blueprint
  cases. Admin and isolated Blueprint builds passed. Desktop and compact
  browser checks verified 44 choices in three groups, exact-file search
  opening its only matched card, Checkout summary placement, Admin order
  columns, and a card-to-node jump. Services still lists its original
  inventory. This is responsive browser QA, not a physical iPhone test.

## Admin Release

- [PR #132](https://github.com/alvarezaaronAI/doggy-ent/pull/132) merged to
  `dev-main` at `08a2832899496cdfd5f3f7b409be1459b05d6bdd`. The exact
  head passed both [GitHub Quality jobs](https://github.com/alvarezaaronAI/doggy-ent/actions/runs/48622070230).
- Built `release/admin-blueprint-page-layout` at `bb7b11f` from the
  previous Admin release source `79bbee7`, adding only Coverage layout
  files and preview guards.
- Promoted `dpl_E1BzgJfN6hNzB4MxBpxHyf2PWfbu` to the regular protected
  Admin alias. Confirmed it serves the new Coverage layout bundle and
  still redirects unsigned viewers to Vercel Authentication. Rollback:
  `dpl_BMAvCnyTSvEcAFaYtqrajn46QGGx`.
- No storefront, API, auth, database or provider changes.

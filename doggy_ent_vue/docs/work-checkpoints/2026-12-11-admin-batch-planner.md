# Admin Batch Planner Checkpoint

- Branch: `feat/admin-batch-planner` from clean `origin/dev-main` at `a48a7ce`.
  The original branded email worktree is untouched.
- Implemented: meat receipts, yield and target-bag planning, batch posting
  with lot and cost history, protected Admin route and Blueprint simulation.
  [Design and limits](../architecture/batch-planner.md).
- New additive migration: `20261211000100_production_batch_planner`.
  Verified it on an independent PostgreSQL 18 cluster bound to loopback.
  No shared schema or data operation is authorized as part of this task.
- Isolated PostgreSQL checks passed for receipt replay, altered request
  rejection, rollback after a late write failure, concurrent stock conflict,
  cost conservation, two lots/two output sizes, and batch replay. All seven
  focused checks passed. Migration status was current with no schema diff.
- Browser: anonymous API access returned 401. Synthetic staff received a
  5 lb package for $30; the 40% model returned 10 three-ounce bags and
  approximately 9.375 lb for 20 bags. Posting 8 actual bags used the raw lot
  and raised counter 4 to 12 without changing the catalog price. After reload,
  the form showed the depleted lot and History showed $4.25 per finished
  bag and $8.00 retained unpacked. No overflow at the observed compact
  viewport. The fixture server and database were stopped afterward.
- The catalog editor preserves batch-linked variant IDs. In the real fixture,
  an older Product form failed with 409; a fresh inventory edit applied
  and kept the posted batch tied to the same SKU.
- Full client (1,064) and server (974; four optional real DB cases run
  separately) suites passed, as did the Admin gateway tests and all app builds.
- Release requires explicit approval for the Railway migration, correct
  target, backup, pending-migration review, then separate API and protected
  Admin validation. Do not deploy integration wholesale into production.

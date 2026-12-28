# CE-018: Production alignment

Owner requested v0.1.2, independent QA before deployment, an immediate
emergency reconciliation rule and no database changes. Patch: same working
features and unchanged gates. Do not enable Apple, live payments or new sends.

- Branch release/v0.1.2 from v0.1.1 (66a9975), descendant of main 1dc6bdb.
  Only the shipped Admin surface and build inputs from 69f4c27, with
  version-aware build and engineering controls from dev-main 6f5188e.
- Baseline and fallback for this release: shop dpl_AJ6H3e4r5wnMsCniudFz5troqaBF,
  protected Admin dpl_34aUACX28198NF1e1tWd1VkfQwLb, API
  2d50d2c9-f733-4d50-8525-96b30d9633ec. Restore affected known-good
  artifacts if necessary; never rebuild old main or revert shared data.
- [QA 018](../qa/runs/2026-12-26-018-production-alignment.md): local
  suites, desktop and phone fixtures passed. Both deployment exclusion
  lists repaired. Hosted acceptance still pending at candidate freeze.
  Check all 30 existing migration signatures and no pending changes before
  main. Studio is already installed; exclude the three later development
  migrations. Verify each production artifact and add the annotated tag only
  after acceptance. Backmerge main into dev-main with a second reviewed PR.
- Coordinator: verify both GitHub Quality jobs and independent reviews
  against the frozen release. A main merge starts production deployments;
  check aliases, version, API health, access controls and unchanged gates.
  Add exact commits, production IDs and remaining integration-only work
  to the reconciliation record. Stop on drift or pending schema changes.

## Production accepted 2026-12-28

Owner authorized this patch only, without database changes. The production
gap came from previously scoped deployments outside main. The new
[mandatory rule](../../AGENTS.md#production-reconciliation) closes that
gap before the next routine release.

- [PR #150](https://github.com/alvarezaaronAI/doggy-ent/pull/150):
  release/v0.1.2 at 1fc6cde, base 1dc6bdb. Both [Quality jobs](https://github.com/alvarezaaronAI/doggy-ent/actions/runs/52287310520)
  passed before merge. The merged tree is identical to the reviewed head.
- [v0.1.2](https://github.com/alvarezaaronAI/doggy-ent/tree/v0.1.2):
  annotated tag on main c7bae14a92cb59e59c634a93b92efca6a756ba28,
  pushed and peeled on GitHub after production acceptance.
- All three production builds report that same main commit. Storefront
  chaseandevie.com: dpl_7tgfSqmzKAiuDhdNSooTY9ZjQ33b. Protected Admin
  doggy-ent-admin.vercel.app: dpl_7B7DdATa2ydcLkotRmVLpfJnQzGh. Railway API:
  a30f7389-42f8-4639-94fa-afbcef718ab1. Use the original fallback IDs
  above only if this release regresses.
- Database preflight before and after: same 30 completed checksums, no
  pending or applied migrations at service startup. No new data operation.
  The development-only migrations for Stripe order financial sync,
  Batch Planner and yield weigh-ins require separate approval and checks.
- Follow-up branch chore/reconcile-v0.1.2 from 6f5188e merges c7bae14
  into development history. Keep development runtime and its tests, not
  the older production equivalents. Resolved 19 paths and rejected the
  automatic duplicate registration of both Studio routes in server/src/app.js.
  Verified zero diff vs 6f5188e in server, shared, client source/tests
  and Admin runtime. Only deployment exclusions, their test, release
  metadata, policy and documentation are added. Require a reviewed PR
  to dev-main, both Quality jobs, main ancestry and upstream equality at
  close. This does not promote development features or redeploy production.

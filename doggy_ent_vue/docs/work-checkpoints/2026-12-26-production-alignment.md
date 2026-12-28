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

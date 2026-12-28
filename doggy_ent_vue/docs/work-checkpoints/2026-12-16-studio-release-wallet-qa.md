# Hosted Content Studio and test payments

Owner authorized only the three Studio tables after backup and preflight.
The clean verified-signup checkout was used, not the original branded-email
checkout. [Studio source](https://github.com/alvarezaaronAI/doggy-ent/pull/141)
is integrated in dev-main. Do not deploy the full integration branch.

- Fresh private restricted PostgreSQL dump, archive listing and full decode
  succeeded. Confirmed target, no lock blockers, 29 expected migrations with
  matching checksums. Applied only 20261215000000_content_studio.
  Read back 30 matching migrations, three Studio tables and two enum types.
- Railway production API: release/content-studio-api at 6b5086a, based on
  1dc6bdb, deployment e5e3147a-fa3c-4bb3-ad30-ec9b421136bf. No changes to
  payment, inventory, account or provider configuration.
- Vercel doggy-ent-admin: release/content-studio-admin at 490f281 based on
  3b96cec. Staged Admin-only archive with the existing public policy data;
  promoted dpl_CugVsuQkfDA6VPnwLRxxWZn3871X. Do not use this branch's API.
  Storefront remained dpl_AzwqoFmXPVaD8CKzLGejdC4tA3No.
- [QA 013](../qa/runs/2026-12-16-013-studio-and-wallets.md) covers the
  release, unresolved device tests, and partner gate. Next: arrange existing
  viewer access, then have staff issue the partner code separately. Do not
  publish drafts or test against real orders.
- Rollback: revoke issued codes first, then promote previous Admin
  dpl_BpbAPxXs7gnmqohMEW99XGF7t1NG and restore the previous API
  f86d6739-2181-4b1f-ba7f-68d4a0f28e5c. Preserve data and migration history.
  Main remains behind these scoped deployments; reconcile before replacing either.

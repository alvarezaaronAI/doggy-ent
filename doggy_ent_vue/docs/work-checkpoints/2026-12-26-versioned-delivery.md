# CE-017: Versioned delivery

Approved: mandatory routing and Definition of Done, a subtle storefront
version, and deploy the previously approved Apple prerequisites only. No
provider activation, purchases, new migrations, real transactions or sends.

- Integration: feat/versioned-delivery from fe9773f. Prior #145 merged explicit
  Apple linking off by default. Original branded-email edits remain separate.
- Candidate: release/v0.1.1 from storefront 66e9f5e plus the current API
  651922d, only the reviewed Apple code and footer changes. Keep the private
  Admin build untouched. Patch because no new sign-in method is available.
- Previous hosting targets for rollback: Vercel dpl_AzwqoFmXPVaD8CKzLGejdC4tA3No
  and Railway e0fc42fb-9a19-49be-bd64-0b4bc91fa042. Restore the prior storefront
  first, then the compatible API if needed. No destructive data rollback.
- Release source: 66a9975b9ba536796ccbdaca94b41dab17588c4a on
  release/v0.1.1. Compare client against 66e9f5e and server/shared against
  651922d. That second comparison is 12 auth source/test files and **no**
  Prisma diff. The Content Studio and staff invitation code in this branch
  was already deployed. Do not merge all of dev-main into main: unrelated
  inventory/payment migrations and other features are outside this release.
- [QA 017](../qa/runs/2026-12-26-017-versioned-delivery.md) local pass.
  Read-only production preflight confirmed intended API/database, matching
  checksums for 30/30 completed migrations, staff gateway required, Apple
  disabled and Stripe test mode. No migration, credential or setting changes.

## Accepted release

- [PR #148](https://github.com/alvarezaaronAI/doggy-ent/pull/148) from
  feat/versioned-delivery c8813a4, both GitHub Quality jobs passed (run
  51993393616), merged d3edff1785828a1613051ef7aad03768f595b67f.
  Local dev-main fast-forwarded, synchronization verified. Main remains
  1dc6bdb1552a965645da8e05932cddf1cfc7ef9d, not the hosted source.
- Existing API 2d50d2c9-f733-4d50-8525-96b30d9633ec succeeded from
  server/shared. All 30 migration signatures still matched after startup.
  No new data operations, paid resources or provider configuration.
- Storefront dpl_AJ6H3e4r5wnMsCniudFz5troqaBF from client/shared/VERSION
  built without moving the domain. Promoted only after API acceptance and
  checked the alias, desktop and phone on https://chaseandevie.com.
  Private Admin remained dpl_34aUACX28198NF1e1tWd1VkfQwLb.
- Annotated [v0.1.1](https://github.com/alvarezaaronAI/doggy-ent/tree/v0.1.1)
  pushed after verification. Remote peeled tag matches 66a9975. Source
  fallback: storefront 66e9f5e9689682d20e1e30c9e7457cb8c0de7351;
  API 651922d3d36b68d52f5aea54d63fe9954676ab97. Prefer the prior artifacts
  above. Verify the permanent domain and API after recovery.
- Next change: use current dev-main guidance, not the older email or release
  tree. Include VERSION above client in future storefront and Admin build
  contexts. Check for unique IDs, existing release tags and unrelated changes
  before promotion. Keep Apple gates off pending [activation checks](../architecture/auth-roadmap.md#sign-in-with-apple-activation-deferred).

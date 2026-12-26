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
- Next: guarded integration, deploy clean scoped server/shared and
  client/shared/VERSION archives, verify permanent domain and tag. Include
  VERSION above client in future storefront and Admin build contexts.

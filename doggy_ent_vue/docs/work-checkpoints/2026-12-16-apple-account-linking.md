# Apple account linking: activation deferred

Task branch feat/apple-account-linking from b97b102 in the clean
verified-signup checkout. The original branded-email checkout was left alone.
[QA 014](../qa/runs/2026-12-16-014-apple-account-linking.md) records device
previews and test evidence. No production deployment or account changes.

- The existing profile and shared account/checkout form use the
  [customer authorization contract](../architecture/auth-roadmap.md).
  The Blueprint marks Apple as a simulation, not an operational provider.
- A verified active customer must start linking within five minutes of a new
  session. Better Auth checks the originating session at callback. The verified
  email must match. A new Apple identity cannot create a user by signing in.
  Failure leaves existing credentials and orders in place.
- Payment wallets are independent. See [QA 013](../qa/runs/2026-12-16-013-studio-and-wallets.md).
  No paid service, membership, Apple key or provider settings change.
- Before any activation: verify App Store eligibility, Apple branding and
  disclosures, developer enrollment, Services ID, key and rotation. Review
  the security boundary independently. Arrange isolated acceptance for the
  exact host and test both sign-in and checkout on real Apple devices, including
  cancellation, mismatched addresses and revoked Apple access. Review the
  provider disconnect/revocation process. Do not turn on the switches now.
- Rollback: leave both gates unset. A reviewed integration revert is separate
  from hosting rollback. No schema rollback or deletion of linked accounts.

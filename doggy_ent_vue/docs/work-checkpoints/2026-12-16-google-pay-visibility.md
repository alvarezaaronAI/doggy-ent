# Google Pay Visibility and Wallet Name

Baseline: public storefront `dpl_58u6GH3HthJRSWrTVUKvuNHagAJo` from the
[Google activation](2026-12-09-google-policy-release.md) at `1dc6bdb`.
Task `fix/google-pay-visibility` from `dev-main` at `fdfc015`.

Reproduced the hidden Google Pay button in a fresh Chrome checkout. The
configured Google Pay method used Stripe's automatic option, which does not
cover Safari and iOS Chrome. The existing component now explicitly requests
Google Pay where allowed, keeps Admin disablement and card fallback, and
passes Chase & Evie Co. (Test) in test mode rather than relying on the
fallback merchant label. No payment mode, settings, order or API changes.

[QA 012](../qa/runs/2026-12-16-012-google-pay-visibility.md) separates
visible-button evidence from native device acceptance. Only stage a storefront
artifact based on the recorded live source with the wallet component and test.
Do not promote dev-main, which includes unrelated pending migrations.
Verify the test mode, existing routing and the wallet diff before promoting.
Rollback is the storefront baseline above; leave Admin and Railway untouched.

## Public verification

- [PR #142](https://github.com/alvarezaaronAI/doggy-ent/pull/142) merged into
  dev-main at `6107c67` after client and server Quality run 49763010969 passed.
- Scoped `release/google-pay-visibility` at `66e9f5e` from `1dc6bdb` carries
  only the identical component, test and branch build exclusions. The release
  build, 862 client tests and nine hosting tests passed. Main did not advance.
- Staged and promoted storefront `dpl_AzwqoFmXPVaD8CKzLGejdC4tA3No`.
  The apex serves the same asset as staging. Public Google sign-in readiness
  is still canonical only. Admin remained protected. No Railway deployment,
  migration, charge, order, provider settings change or email.
- The [post-release check](../qa/runs/2026-12-16-012-google-pay-visibility.md)
  confirmed the rendered Google Pay control, not native Apple Pay wording.

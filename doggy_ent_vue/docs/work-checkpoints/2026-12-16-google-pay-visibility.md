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

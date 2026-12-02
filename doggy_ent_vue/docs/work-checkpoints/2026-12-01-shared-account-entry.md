# Shared Customer Account Entry (2026-12-01)

## Scope

- Branch `refactor/shared-account-entry` started from synchronized `origin/dev-main` at `2660301`. The production source was `bee3337`; its tree matched integration before this task.
- Checkout previously used the same Better Auth backend but separate form markup and a separate form controller. The existing Account controls and shared form flow now render from `AccountEntry.vue` in both hosts. Checkout retains the in-place dialog, guest exit and its existing verify-to-checkout handoff.
- The refactor changes no backend, database schema, DNS, provider configuration, payment settings or checkout calculations. The task branch is excluded from storefront and staff Vercel deployments, like `dev-main`. Do not redirect the old storefront URL as part of this refactor.

## Verification

- Focused account, checkout presentation and encrypted draft suite: 75 passed. Full client suite: 846 passed. Storefront build passed with a loopback-only API.
- Rendering tests compare the same input markup and accessibility/autofill attributes in the page and popup. State tests cover email/password confirmation, session-confirmed success, pending signup, the email-bound callback on resend, mode switching and duplicate-submit protection.
- Chromium at 1280 and 390 pixels with a loopback-only test API passed control parity, focus restoration, validation focus, password visibility, review, pending signup, resend, guest exit, opening password recovery without losing entered details, and verify/sign-in restoring the same bag and shipping draft in a new tab after the original closed. No production account or provider calls.
- Git steward audited the clean baseline. The independent QA review caught the route exits and resend behavior; reset/privacy links now keep checkout open, and changing only the password keeps resend available. A created account whose browser session cannot be retained uses the same explicit sign-in recovery as the Account page rather than retrying signup or silently reusing the password.
- No hosted mail or payment ran during local or GitHub CI checks.

## Production Release And Hosted QA

- [PR #91](https://github.com/alvarezaaronAI/doggy-ent/pull/91) integrated the reviewed task. [PR #92](https://github.com/alvarezaaronAI/doggy-ent/pull/92) shipped only that diff to main at `86b4fed` after both exact-head [Quality jobs](https://github.com/alvarezaaronAI/doggy-ent/actions/runs/46717309069) passed. Sync verified for the local main and integration branches.
- The Vercel storefront (`dpl_8YU8QfeBJijq31SHaPUyR8Kbe8vu`) and protected staff build (`dpl_HPLudehmgUuhJtbLpAHNCVDPdTbd`) reached READY; Railway API `0660a9f8-a5c2-4f42-880a-fe5fcdaebb21` reached SUCCESS at the same main SHA. Before merge the production DB check was read-only: all 29 migrations matched, zero pending, unfinished, or extra. No schema change, provider configuration change, new paid resource, or redirect.
- 2026-12-02: the real checkout signup dialog rendered the shared form, sent one verification message to the approved test alias, and Better Auth denied sign-in before confirmation. The branded link succeeded and kept checkout as the sign-in return. One reset message arrived, its branded link changed the password, and sign-in with the new password returned to checkout with the saved bag and a confirmed verified Better Auth session. Gmail showed DKIM and DMARC pass for both messages.
- Signed-in checkout displayed a reviewed shipping address and a server-confirmed order total. Stopped at Stripe Sandbox payment with no card entry, payment intent, order, charge, or shipping label. The hosted browser restarted between signup and confirmation, so the original encrypted shipping-draft restore was not re-proved on production; it passed the local desktop/mobile test above. No other test account or email was used.
- The exact integration release revision had no Vercel shop or staff deployment. Existing staff access protection remained active, and the legacy storefront checkout returned 200 without a redirect. See the [branded cutover checkpoint](2026-12-01-branded-storefront-domain.md) before a redirect.

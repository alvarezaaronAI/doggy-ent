# Shared Customer Account Entry (2026-12-01)

## Scope

- Branch `refactor/shared-account-entry` started from synchronized `origin/dev-main` at `2660301`. The production source was `bee3337`; its tree matched integration before this task.
- Checkout previously used the same Better Auth backend but separate form markup and a separate form controller. The existing Account controls and shared form flow now render from `AccountEntry.vue` in both hosts. Checkout retains the in-place dialog, guest exit and its existing verify-to-checkout handoff.
- No database, server, DNS, provider sends, payment settings or checkout calculation changes. The temporary branch is excluded from storefront and staff Vercel deployments, like `dev-main`. Do not redirect the old storefront URL as part of this refactor.

## Verification

- Focused account, checkout presentation and encrypted draft suite: 75 passed. Full client suite: 846 passed. Storefront build passed with a loopback-only API.
- Rendering tests compare the same input markup and accessibility/autofill attributes in the page and popup. State tests cover email/password confirmation, session-confirmed success, pending signup, the email-bound callback on resend, mode switching and duplicate-submit protection.
- Chromium at 1280 and 390 pixels with a loopback-only test API passed control parity, focus restoration, validation focus, password visibility, review, pending signup, resend, guest exit, opening password recovery without losing entered details, and verify/sign-in restoring the same bag and shipping draft in a new tab after the original closed. No production account or provider calls.
- Git steward audited the clean baseline. The independent QA review caught the route exits and resend behavior; reset/privacy links now keep checkout open, and changing only the password keeps resend available. A created account whose browser session cannot be retained uses the same explicit sign-in recovery as the Account page rather than retrying signup or silently reusing the password.
- No hosted mail, payment or branded-domain acceptance was run for this refactor. Keep `main` and the legacy address unchanged until review and release checks pass. See the [branded cutover checkpoint](2026-12-01-branded-storefront-domain.md) for the separate live acceptance.

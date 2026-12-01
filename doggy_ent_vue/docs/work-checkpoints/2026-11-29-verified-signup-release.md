# Verified Signup Release

Date: 2026-11-29 Pacific. Task: `feat/verified-customer-signup`. Owner approved
deployment to the existing live targets. No activation of customer emails or
verification enforcement, live payment changes, Vercel upgrade, or new paid
infrastructure. See [checkout verification QA](2026-11-29-checkout-verification-return.md)
and [custom sender QA](2026-11-29-custom-sender-qa.md).

## Release Plan

- Existing Vercel shop and protected admin builds skip this exact task branch
  and `dev-main` using source-controlled `git.deploymentEnabled`; `main` is
  unchanged. The preview API was shared with production, so do not use old
  preview aliases for testing. No project settings or protection change.
- Git Steward reviews the complete task and release diffs, requires both
  Quality checks on each current PR before merging, then synchronizes clean
  primary branches. Release Operator verifies the hosted targets and live
  feature flags. Confirm shared migration history is current before releasing
  the backend, which uses the normal migration-checking startup. This release
  has no added migration.
- Hosted launch test remains separate. Do not create production customer
  accounts, send real mail, process payments or change provider credentials
  while checking release smoke. Confirm shop/checkout availability and the
  protected staff boundary. Verify the verification and mail switches are off.

## Separate Dev Deployment

Keep `main` on the existing storefront, protected admin and Railway production
API/database. Bind `dev-main` to a stable protected Vercel Preview with its own
preview-only API variables, and to a new empty Railway staging environment with
an independent API and PostgreSQL. Add the staff preview only when its separate
gateway and staff sign-in are ready. Do not duplicate production services,
variables or data. Use explicitly safe fixtures, isolated auth/session keys,
Stripe sandbox, mock staff mail, and at most an allowlisted test inbox for
verification. Cross-target requests, origins, callbacks and all key scopes
require acceptance before reopening previews. Provisioning and ongoing usage
costs require a later decision; no upgrade is needed to design this.

## Checkpoint

The release preflight found all 29 production migration checksums matched,
with no pending or failed migration. A fresh read-only private backup was
listed (248 entries), fully decoded and kept outside Git (checksum reference
`c0683dcc2d8f`). No production restore was run; rollback is to the previous
known-good Vercel and Railway artifacts with no schema rollback required.

The final candidate does not write a checkout draft unless signup returns
verification pending. Public Cookies & Storage draft wording is unchanged for
this release; review the disclosure before enabling the feature. The revised
client suite (844), server suite (922), both builds and admin gateway checks
(7) passed. Isolated browser acceptance rechecked the branded email and checkout
return with the saved bag, shipping address and available delivery choice.

## Deployed And Verified

- [PR #84](https://github.com/alvarezaaronAI/doggy-ent/pull/84) integrated
  feature head `3954654` to `dev-main` at `d089bd4`; [PR #85](https://github.com/alvarezaaronAI/doggy-ent/pull/85)
  promoted that exact integration head to `main` at
  `3d0e406d38216afc1a0572fafdd600f00bb7362c`. Client and server Quality passed
  both current heads. No Vercel deployment was created for either the feature
  head or the integration commit.
- Exact production SHA confirmed: Vercel storefront
  `dpl_GZNdyG6cuQvYWqRna7VHs6xrwn7y` READY and serving its stable alias;
  Vercel admin `dpl_CjSEMP4TZ8w8FDZGtoZmd6yaztbv` READY and serving its
  protected stable alias; Railway `6a041064-bea1-48b0-894a-d46c31dcb107` SUCCESS.
- Public store, backend health and checkout returned 200. Browser check
  confirmed split-name fields, email confirmation, minimum password guidance
  and the verification page. No live account was submitted. Unauthenticated
  admin returned 302, direct admin API returned 403, same-origin resend
  returned the expected unavailable response to an empty request, and
  password reset remained unavailable. Payments stayed Sandbox, with no
  real/test charge initiated in production. Customer sending, verification
  enforcement and auto receipts were not enabled.
- Previous rollback artifacts were storefront `dpl_7Pyb7HiKjh1qdqgGhqQxdJsMujbN`,
  admin `dpl_4DNVoLoZV2Tbr5Hv9huM265aukVe` and Railway
  `d83c52de-152e-431b-91ba-83b4cc08f1c9`, all at `1580ad6`. Do not use
  database restore for a routine source rollback; confirm before any shared DB
  action. Main and integration application trees matched at rollout. The
  original dirty local worktree was not changed.

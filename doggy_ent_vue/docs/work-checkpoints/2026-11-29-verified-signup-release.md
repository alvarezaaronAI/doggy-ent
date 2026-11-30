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
(7) passed. GitHub and hosted outcomes must be verified and recorded separately;
local success is not evidence of a deployed change.

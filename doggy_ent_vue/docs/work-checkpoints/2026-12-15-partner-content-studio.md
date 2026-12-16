# Partner Content Studio

Started on `feat/partner-content-studio` from `dev-main` at `d16db39` in
`doggy_ent-verified-signup`. Preserve the unrelated email edits in `doggy_ent`.
Both Vercel projects exclude the task branch. Do not promote the entire integration
branch: unrelated migrations are not authorized. The [wallet QA](2026-12-12-stripe-wallet-sandbox-qa.md)
still requires native wallet evidence before accepting live money.

## Implementation and verification

The [Admin workflow](../admin-experience.md) and [hosting contract](../architecture/admin-hosting.md)
cover 38 templates and collections, 74 image and 715 text entries. The 113
launch priorities include core branding, Home, story and the initial chicken,
beef and lamb products. The references are illustrative, not screenshots of
live records. Drafts replace a single revision, not a full history. The
approved-only handoff is for a later scoped implementation, not auto-publishing.

[QA 011](../qa/runs/2026-12-15-011-content-studio.md) passed the local multi-browser
submission and review lifecycle on isolated PostgreSQL, including the additive
`20261215000000_content_studio` migration. The temporary staff fixture, invitations
and database are disposable; never carry them forward. No shared data change.
The existing shop already serves wallet checkout in test mode; the exact
`chaseandevie.com` domain was registered in the named Stripe Sandbox only.
Both wallet domain statuses were active. No real-money activation or native
wallet charge/refund acceptance. Apple sign-in stays deferred.

## Original hosted release plan

Superseded by the [release checks](2026-12-16-studio-release-wallet-qa.md).

Integrate via a scoped PR to dev-main only. Before any API rollout obtain
specific approval for the Studio tables, a fresh private backup and confirmed
migration preflight. The integration branch also contains unapproved Stripe
financial sync and production planner/weigh-in migrations. Do not deploy that
combined branch or use server startup as a check. Prepare a separately reviewed
release containing only the approved changes. Verify the gateway, partner
viewer access and no-store behavior on the hosted site before issuing a code.
Rollback: revoke partner access first, then restore the previous Admin and API
artifacts. Preserve private data; no destructive schema reversal.

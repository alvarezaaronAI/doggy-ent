# QA 018: Restore the production source of truth

[CE-018](../../work-checkpoints/2026-12-26-production-alignment.md).
Use isolated fixtures for shopper, staff and gateway tests. No production
accounts, invites, transactions, shared migrations, provider sends or
credential changes. Lead owns the database fixture and release operations.
Separate acceptance is required for hosted behavior.

## Verification

Git review: main is an ancestor of v0.1.1. No combined production release
is allowed from the whole integration branch. Use the deployed Admin as the
baseline for its routes, gateway, Studio, accounts and Blueprint.

## Candidate evidence

- Source: release/v0.1.2, v0.1.1 plus the deployed Admin and build
  controls. Compared to 66a9975: no change to server, shared, customer
  gateway or customer components. Compared to 69f4c27: no change to
  Admin runtime, domain UI, router or client dependency lock. Blueprint
  already reflects the shipped features; no new operation to map.
- git_steward and release_operator identified separate deployments and
  three automatic main targets. Do not merge dev-main wholesale. The
  coordinator verified production migration metadata read-only: 30 matching
  checksums, no unfinished or pending migrations. The existing Studio
  migration is absent from old main but already installed. Recheck before
  merge because Railway starts with the migration deploy command.
- commerce_guardian confirmed no new stock, payment or order path.
  Apple sign-in, recovery and financial sync remain off. Stripe remains in
  test mode. No new data or spending: no customer_data_steward assignment
  or systems_reviewer escalation needed.
- security_responder flagged seven historical release exclusions missing
  from the combined deployment rules. Reproduced with a new Admin test,
  restored both lists, then verified all 79 keys per project include
  every prior exclusion and allow main. Both task branches are excluded.
- customer_experience caught missing API and public payment inputs in the
  offline QA fixture. Never promote that artifact. Separate storefront
  rebuild with the already-public inputs: index-CDekl1-D.js, identical
  HTTP module and matching test payment configuration. Use clean hosted
  builds with existing deployment settings.
- qa_engineer, desktop and phone (1440/390): keyboard policy links, footer
  v0.1.2, catalog failure/retry/empty states, shared sign-in and checkout,
  guest bag reload, focus restoration, reduced motion and public Admin
  isolation passed on isolated fixtures (index-rDtPP9wX.js). Initial JS
  gzip 109.42 KiB vs 109.43 KiB, no new blocking requests or queries.
- Independent Admin QA (index-APLNMKt9.js) passed signed-out guards,
  session failure, synthetic sign-in/out, accounts, Studio, manual receipt
  guard and Blueprint on both viewports. Replay made zero requests;
  canvas checks found 7,038/5,164 visible pixels. Planner and financial
  sync controls absent. No hosted staff session used.
- docs_curator confirmed the rule and flagged pending release evidence.
  The release PR pins the candidate; record hosted acceptance separately
  on the dev-main reconciliation PR after successful deployment.

## Checks run

All passed locally: npm test in client (947), server (993, including
disposable PostgreSQL fixtures) and admin (18); node --test for Git
preflight, payments, release version and security preflight (37).
Client, storefront, Admin and server builds passed. Studio (789 slots)
and Blueprint sync checks passed. The temporary database was stopped.
No actions on customer accounts, live mail, purchases or refunds. A real
wallet, physical Safari and authenticated production staff flows were not
tested. Require exact-head GitHub Quality, hosted checks and release
evidence before claiming completion.

## Release verification 2026-12-28

- Frozen head 1fc6cde: security_responder independently reproduced the
  guard failure on either old config and passed 31 focused checks.
  customer_experience cleared the configured artifact using stubbed
  requests for direct catalog and same-origin session/checkout routing.
  qa_engineer repeated the source comparison, 930 + 18 + 4 focused
  checks and isolated phone/desktop tests. Both GitHub Quality jobs
  passed. release_operator confirmed targets and fallback artifacts.
- Live main c7bae14: the served storefront entry file matched the
  configured build byte-for-byte. On Chrome at 390 and 1440 px the footer
  changed from v0.1.1 to v0.1.2 with four policy links and no overflow.
  Google present, Apple sign-in absent, no unexpected alert or page errors.
  Local evidence: v012-before-footer-{390,1440}.png and
  v012-live-footer-{390,1440}.png, separate from source control.
- Anonymous checks: API health OK, products nonempty, checkout and
  account routes reachable, public session empty, staff API denied (403),
  protected Admin challenged (302). release_operator independently
  confirmed all three production commits, aliases, Admin protection and
  service health. No real sign-in, charge, email or refund performed.
- Coordinator repeated read-only migration and configuration checks.
  Railway reported 30 migrations and none pending. No provider settings
  or credentials changed. For the development sync, Admin 19/19, version
  tests 4/4 and release:check passed. No second production release needed.

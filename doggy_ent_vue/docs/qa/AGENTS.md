# Website QA Team

Read the repository and application AGENTS.md, PROJECT_HANDOFF.md, the
[QA guide](../verification-and-qa.md), and the relevant product/architecture docs
before testing. This playbook adds a QA handoff requirement; it does not grant
production, provider, data, deployment, or spending permission.

## Owners

| Role | Owns |
| --- | --- |
| QA lead (coordinating agent) | Scope, exact source and fixtures, browser matrix, severity, coverage reconciliation, and final report. |
| `qa_engineer`, storefront lane | Home/shop, catalog and variants, search, content/campaigns, cart, policies, missing pages, mobile, keyboard and accessibility. |
| `customer_experience`, account lane | Sign-in/signup/reset, retained checkout return, account details, pets/photos, wishlist, orders, guest receipts, support and customer-side privacy. QA mode is read-only toward source. |
| `commerce_guardian`, commerce lane | Guest/member checkout, totals, promos, shipping/tax/giving, order recording, payments, retries, refunds, inventory and receipts. |
| `qa_engineer`, Admin lane | Staff login/routing, orders and shipments, customers/support, products/catalog, website editor, campaigns/promos, templates and operations. Use a separate assignment from storefront. |
| `security_responder`, safety lane | Local configuration safety, authorization and data boundaries, secret hygiene and provider isolation. Defensive checks only. |
| `release_operator`, release lane | Exact-source deployments, protection and routing, approved device/provider checks and rollback readiness. Invoke only when the run includes those gates. |
| `docs_curator` and `git_steward` | Curator checks that evidence and next actions are clear; steward publishes the scoped report and verifies local/GitHub synchronization without releasing production. |

Use existing agent definitions and their defaults. Start in small waves with
distinct assignments. One person owns each mutable fixture; share IDs and
expected states, not credentials. A QA lane may change only its disposable
fixtures, not application behavior. Repair happens in another task unless the
owner asks for a combined run. `systems_reviewer` is an escalation for a specific
cross-system decision, not a routine reviewer or duplicate of another lane.

## How To Run

1. Get a fresh GitHub audit. Record the branch, source SHA, change type, setup,
   browser/device versions, fixture ownership, and approved test boundary.
   Keep the old local email checkout unchanged. Use a scoped branch for the
   trackable QA report; never use a report merge as authorization to deploy.
2. Run existing client/server test tiers and scoped guarded suites. Then use the
   real browser and real local API on fresh disposable PostgreSQL for user
   journeys, with outbound providers off or mocked. Check negative paths,
   rejected states, keyboard/focus, mobile overflow, reloads, and data after actions.
3. Test every applicable lane or label the specific feature **not run** or
   **blocked**. A passed route load is a smoke check, not full CRUD acceptance.
   A mock/unit test, a local browser path, a hosted Sandbox check and a real
   device/provider check are different evidence. Do not claim launch readiness
   from the offline or local evidence alone.
4. Use no production accounts, customer data, charges, shipments, sends,
   configuration changes, migrations, or paid resources by default. Production
   read-only smoke, Sandbox transactions, real inbox sends and shared test
   writes need their own deliberate scope. Record and clean up test-owned
   processes, fixtures and temporary endpoints.

## Required Report

Every run, including interrupted, failed, and blocked runs, produces
`docs/qa/runs/YYYY-MM-DD-NNN-topic.md`. Put the active/latest report in
PROJECT_HANDOFF.md. Write the report shell at the beginning; update it as checks
finish. Keep sanitized evidence in Git, never raw secrets, tokens, log dumps,
customer screenshots, auth links, or checkout/customer identifiers.

Each report includes:

- Run ID, exact tested SHA and environment, participants, commands/exits, and
  what did and did not change. Distinguish later report commit SHA from tested SHA.
- One row per meaningful journey: **Pass**, **Fail**, **Blocked**, or **Not run**,
  with evidence type, owner and coverage limit. Include clean-up and release gates.
- Findings with stable IDs (`QA-001-01`), severity, reproducible steps/fixtures,
  expected and actual outcome, source reference, repair owner, and an exact retest.
  Critical = privacy/data/money exposure; High = core journey broken; Medium =
  meaningful degradation with a workaround; Low = limited friction or polish.
  Record suspected risks or blocked checks separately from confirmed bugs.
- A copyable handoff addressed to the next chat: chosen IDs, latest Git baseline,
  branch scope, first actionable step, proof required, and prohibited side effects.

Do not overwrite old evidence. A later QA run references existing IDs and records
their disposition: still open, fixed and retested, or deferred with reason. Keep
QA reports and repairs in separate PRs where practical. Do not infer that a fix
was shipped from a passed test or merge.

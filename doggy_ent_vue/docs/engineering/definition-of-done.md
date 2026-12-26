# Definition of Done

Applies to every feature, bug fix, urgent fix and behavior-changing refactor.
The coordinator owns the checklist. Use one short task record in the PR and,
for long work, a linked [checkpoint](../work-checkpoints/). Reference the
same record from the [handoff](../../PROJECT_HANDOFF.md). A resumed task
reconciles existing evidence before doing more work. An explanation or
preview request does not authorize a release.

## Automatic assignment

At intake, start the Git steward and the most relevant domain role. Route
again when the affected files or risks change. Launch small waves, not every
role for every edit. Use the project definitions and
[model defaults](agents-and-workflow.md). Name the agent, deliverable and
outcome in the record. No owner prompt is needed for this delegation.

| Trigger | Required assignment |
| --- | --- |
| Every product change | git_steward: branch, both remotes and publication safety at intake and close; qa_engineer: independent acceptance of the final candidate; docs_curator: check handoff and evidence. |
| Shopper UI, forms, accounts, checkout return | customer_experience: shared components, session, failure and return behavior. |
| Payment, price, tax, order, stock, campaign or staff permissions | commerce_guardian: totals, ownership, retries, authorizations and side effects. |
| New or changed personal data, retention, consent, tracking | customer_data_steward: purpose, minimum fields, lifecycle and deletion. |
| Auth, credentials, private data exposure or security boundary | security_responder: read-only risk review first. |
| Deployment, provider, infrastructure or live check | release_operator: environment, startup, rollback and exact artifact verification. |
| Unresolved consequential cross-system decision | systems_reviewer (Astra): one independent question, no overlapping review. |

One Git writer, one owner per fixture, disjoint worktrees for concurrent
writers. If an agent is unavailable, record the gap and use an equivalent
independent reviewer or stop the affected gate. The implementer cannot
self-approve. Record skipped conditional roles as not applicable with a
reason. These are instructions to the active coordinator, not unattended
bots. No agent can grant deployment, data, credential or spending permission.

## Acceptance checklist

At every step record pass, fail, blocked, not run or not applicable with
evidence. A required failure, missing proof or changed candidate reopens
the affected step. Never turn a blocked release into a completed release.

1. **Requested.** Reuse a unique issue/QA ID, or allocate the next unused
   CE-NNN after a fresh fetch. Recheck uniqueness before merge. Record user
   goal, in/out of scope, acceptance cases, owner, priority and target.
2. **Analyzed.** Verify actual source, branch and live baselines. List affected
   widgets, consumers, API contracts, tables, access, providers, costs and
   deployment targets. Identify rollback artifacts and irreversible effects.
   Pick the [version increment](git-workflow.md#versioning), explain why and
   note the previous version. Before a UI change capture sanitized desktop
   and narrow reference screenshots. For a bug, reproduce it first.
3. **In development.** Follow the existing Vue and server layers. Search
   for reusable widgets, handlers and validation, justify any duplication,
   and preserve guest, customer and staff boundaries. Add a regression test
   for every bug that fails before and passes after. For device-only behavior
   keep a repeatable manual regression case and automate the nearest boundary.
   Incomplete capabilities stay behind server-enforced, default-off switches;
   verify both paths and document the owner and removal condition.
4. **Code reviewed.** Review the entire diff, permissions, input/output and
   feature flags. Use existing centralized issue capture for actionable
   failures: record sanitized operation, time, correlation and retry context
   once; give customers a safe next action. No raw provider data or secrets.
   Decide what staff can see, diagnose and safely retry; test access and audit
   history. Update impacted [Blueprint](../architecture/system-blueprint.md)
   routes, widgets, real source paths, service inventory and success/failure
   replays with no real side effects. Record why no map change is needed
   for presentation-only work.
5. **QA passed.** Use isolated fixtures and the [QA playbook](../qa/AGENTS.md).
   Require a separate reviewer verdict for the tested revision and repeat
   impacted checks after fixes. Test success, denial, failure, retries, empty
   and loading states, desktop, phone, keyboard focus and reduced motion.
   Attach sanitized before/after evidence for changed screens. For a new
   screen use its prior entry point. Run the applicable suites, build and
   accessibility checks. Include the [budgets](#review-budgets) below.
6. **GitHub synced.** Update VERSION and CHANGELOG.md for product changes.
   Use the [Git workflow](git-workflow.md) for scoped commits, PR, current
   checks, review, merge and remote verification. Do not promote unrelated
   changes. A successful push is not a merge; neither proves deployment.
7. **Deployed.** Verify the exact environment, config names, approved data
   operations, fallback and release contents. Deploy only the requested
   surfaces from clean reviewed sources. Record each artifact and previous
   known-good build. Stop if the production database has unexpected migrations.
8. **Live verified.** Verify the intended public or protected address, version,
   critical journey, permissions, release-specific health and errors. Check
   that unrelated sites and disabled flags stayed unchanged. Roll back on
   failed acceptance; recheck the previous artifact. Treat data and provider
   changes separately. Issue the immutable source tag after acceptance.
9. **Documented.** Update focused docs, QA results, handoff and release record
   with ID, version rationale, source SHAs, agents, command outcomes, screenshots,
   approvals, PR, environments, migration impact, recovery, unresolved items and
   next steps. The next chat must be able to reproduce or roll back safely.
10. **Complete.** Git steward verifies the remote task and both primary
    branches. Report separately what is integrated, deployed, verified and
    activated. A dev-only request ends at its accepted scope and explicitly
    says **not deployed**. A blocked task names the missing evidence and owner.

## Review budgets

- Accessibility: no new critical or serious findings, broken keyboard paths,
  obscured focus, unlabeled inputs or unintended overflow at 320px and above.
- Performance: compare the same production build and route before and after.
  Investigate any new blocking request, over 10 KiB added compressed initial JS
  or over 10% slower median critical journey in comparable repeated runs.
  Do not waive an unexplained regression. Record the measurements or blocker.
- Database and cost: compare read/write counts for affected paths, review
  query plans on representative fixtures for new expensive queries, indexes,
  bounds, N+1 queries, contention, retention and growth. No unbounded lists,
  new recurring paid resources or sending costs without separate approval.

## Environment boundaries

Local uses disposable data and mock providers. Integration is GitHub
`dev-main`, not proof of a running environment. Private staging must have
its own protected host, API, database and test credentials. Never point
previews at production or call a production-target staged artifact an isolated
test system. If staging is unavailable, report it and use isolated local
evidence only for cases it can prove. Real provider/device gates remain.
Production normally uses a reviewed main release; document exceptions against
the actual hosted source. Check both hosting projects and Railway separately.

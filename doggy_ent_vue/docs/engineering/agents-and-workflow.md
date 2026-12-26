# Project Agents And Workflow

Updated: 2026-12-26. These nine reusable Codex role definitions are not hosted bots, scheduled jobs or new services running in the storefront. They inherit the parent session's access; instructions are not a security sandbox. No global settings, paid agent runtime or provider credentials are installed.

## Roles

| Agent | Job and benefit | Boundaries | Example request |
| --- | --- | --- | --- |
| `git_steward` | Check remote/local history, select a readable task branch, commit/push/create PRs, merge verified work and synchronize main/dev-main | Bounded owner-managed publication; no destructive sync or check/protection bypass | Use git_steward to finish this verified change through integration and main, then sync my primary branches. |
| `qa_engineer` | Run proportionate builds/tests and reproduce customer journeys on desktop/narrow layouts | No real users, payments, email, shipments or shared writes without approval | Use qa_engineer to test signup return-to-checkout and bag persistence with isolated fixtures. |
| `commerce_guardian` | Find pricing, idempotency, inventory, promo/campaign, ownership and authorization risks | Review first, no live transactions or migrations | Use commerce_guardian to review this checkout change and return blockers with tests. |
| `customer_data_steward` | Map existing data, optional profiling, consent, minimization, retention and deletion gaps | No customer exports, new trackers or legal certification | Use customer_data_steward to design an optional pet questionnaire using existing profile/order data. |
| `customer_experience` | Implement repeatable sign-in/create/recovery/profile UX, safe checkout return and shared bag/session behavior | Preserve Better Auth/guest checkout; coordinate privacy with data steward; no independent shared-data/provider/release authority | Use customer_experience to improve a customer journey and verify it with isolated fixtures. |
| `docs_curator` | Reconcile architecture, handoff, command evidence and resumable checkpoints | No invented verification/deployment claims | Use docs_curator to update the handoff and checkpoint from the verified changes. |
| `release_operator` | Verify source/deployment parity, existing targets, startup effects, rollback and post-release health | Managed existing-site releases; migrations/provider changes and 1.0 acceptance stay separate | Use release_operator to verify the main-triggered Railway/Vercel rollout for this ready change. |
| `security_responder` | Triage official advisories, inventory affected credentials, plan and verify approved remediation with resumable receipts | Read-only first; explicit credential/DB/session/provider/network approval, no secret output or unrelated release; human security handoffs remain | Use security_responder to review this advisory and the incident checkpoint, then plan the affected rotations without showing values. |
| `systems_reviewer` | Independently review high-impact contracts, failure states and rollout compatibility across systems | Read-only by instruction; no release, provider, secret, or shared-data operations; no further delegation | Use systems_reviewer to review whether the old storefront and new API can coexist during this checkout rollout. |

Definitions: Git-root `.codex/agents/*.toml`. The coordinating agent must
delegate automatically under the [Definition of Done](definition-of-done.md)
for every feature or fix; the owner need not request individual roles.
Definitions alone do not run a background job. Open a fresh Codex chat in this
trusted repository to pick up changed defaults and newly added roles.

The [official custom-agent guide](https://learn.chatgpt.com/docs/agent-configuration/subagents) documents project-scoped TOML and inherited permissions. The [skill guide](https://learn.chatgpt.com/docs/build-skills) documents repository `.agents/skills` discovery. The `shop-git-workflow` skill provides the Git steward's repeatable procedure and is callable as `$shop-git-workflow` where skills are supported.

## Model Routing

The Git-root `.codex/config.toml` defaults new subagents to GPT-6.2 Sol at Medium. It does not set the primary chat model, speed tier, global preferences, or project trust. Use Codex desktop or CLI with these models available.

| Agent | Model and effort |
| --- | --- |
| `git_steward` | Sol / Light (CLI: Low) |
| `qa_engineer` | Sol / Medium; optionally request Terra / Medium for a browser-only or screenshot assignment |
| `commerce_guardian`, `security_responder` | Sol / High |
| `customer_data_steward`, `customer_experience`, `release_operator` | Sol / Medium; request High for an unusually complex assignment |
| `docs_curator` | Luna / High; the parent resolves disputed evidence |
| `systems_reviewer` | Astra / High, only when invoked for a bounded escalation |

Role-level settings take precedence for fields set in the role file. For an Astra escalation, use `systems_reviewer` for a new, specific decision about cross-system behavior or release compatibility. Do not automatically add it to every risk review. Have the parent or the ordinary domain owner handle routine changes, and give the reviewer only the relevant diff and verified evidence. If Astra is unavailable, report it and use a focused Sol review or defer when the release gate still lacks evidence. No model selection is a substitute for CI, an independent review where required, or owner approval.

## How To Work Together

1. Human describes a bounded change. Git steward audits the baseline and creates a task branch before edits.
2. Main implementation agent makes focused changes following existing Vue/server domains. Separate concurrent write tasks use isolated worktrees and disjoint file ownership, not simultaneous edits to the same files.
3. QA verifies relevant journeys. Commerce guardian reviews high-risk flows. Data steward reviews new fields, tracking, consent and privacy implications when relevant.
4. Docs curator records verified evidence and pending work. Human reviews scope and results.
5. Under the owner's 2026-10-20 [managed-publication instruction](git-workflow.md#owner-authorized-managed-publication), Git steward completes the scoped commit/push/task PR, checks current-head CI/reviews, merges into dev-main and releases through a checked dev-main-to-main PR. Release operator verifies the existing Git-triggered Railway/Vercel rollout. Fetch and fast-forward clean local primary branches afterward. A request to inspect/plan/preview/wait/not publish overrides this flow.

The main agent coordinates these roles during an active task; saved definitions are not a bot watching GitHub when Codex is closed. Git steward owns mutations so two agents never race merges. Failed checks, dirty/divergent work, unexpected changes, unresolved review blockers or unapproved shared-data/provider effects stop the release. Capability or another agent's confidence is not approval. Do not ask repeatedly for actions already covered by the owner's bounded instruction. Follow the workflow's full gates and exceptions.

Invoke Git steward at the start and close of each repository change that is
expected to be published, including documentation. Track the scoped work and
its checks in Git, then push and merge the reviewed PR when the required gates
pass. Record the task branch, PR, merge and sync result, or the concrete gate
preventing them. Read-only questions do not need a branch or commit. Save
checkpoints during long work because credit/time limits cannot reliably be
predicted; record provider-only outcomes without committing secrets or provider
state.

Skip extra roles only for unrelated read-only or non-product tasks. Never
skip the required specialists just because a fix is small. Start with one or
two relevant roles, each with a distinct deliverable. Reserve Ultra for
intentionally parallel work; don't use it for routine delegation. Agent outputs
are proposals/evidence, not approval from the human. CI is deterministic
verification, not an AI agent.

## Installed Supporting Pieces

- [Website QA team playbook](../qa/AGENTS.md): reusable lane ownership, isolation rules, and a run report required for follow-up chats.

- [Git workflow](git-workflow.md): branch, Conventional Commit/PR and version conventions, educational command examples.
- Application `scripts/git-preflight.mjs`: read-only inspection plus optional fetch; tested against isolated Git fixtures.
- [Security response runbook](../security/incident-response.md): issuer/consumer mapping, scoped rotation, verification/revocation, recovery and interruption receipts. `npm run security:preflight -- --check` inventories local env names/presence and source references without values, network calls or writes; `npm run test:security-preflight` exercises synthetic redaction/safety fixtures. A clean result does not certify deployed secrets or complete a rotation.
- Git-root `.github/PULL_REQUEST_TEMPLATE.md`: What/Why/How/Testing/Risks/Rollback/Release.
- Git-root `.github/workflows/quality.yml`: client/server builds and tiers, helper tests, Node 22.15.0, read-only repository token, pinned action SHAs. PRs into dev-main/main or manual trigger. No deployment, migration, customer DB, provider key or external send. First hosted Ubuntu execution passed on PR #31; see [publication evidence](../work-checkpoints/2026-10-20-first-agent-publication.md).
- Quality also runs version-policy tests and compares the proposed version and changelog with the PR base. A manual run tests the policy without assuming a PR base.
- [Launch and data roadmap](../prelaunch/README.md): gates before real sales; policies remain drafts.

CI is not branch protection. Verify current protection on each release. Requiring successful client/server checks, PR review, no force pushes or deletion, and protection for workflow changes is recommended, not implied by CI. CI uses the pull-request event, never a privileged pull-request-target checkout. See [GitHub secure workflow guidance](https://docs.github.com/en/actions/reference/security/secure-use).

Initial connection check: Git fetch works and local `gh` is absent. The owner connected GitHub; PR #31 and hosted checks subsequently succeeded. The [managed-release checkpoint](../work-checkpoints/2026-10-20-managed-releases.md) records later merges, naming/sync changes and hosting verification. Never paste tokens into chat/source. Connector permission is capability, not independent authority beyond the owner's bounded instruction.

## Reuse On Another Website

Copy the Git-root `.codex/agents`, optional project-only model defaults in `.codex/config.toml`, `.agents/skills/shop-git-workflow`, PR template and relevant engineering docs. Adapt the root guide, application path, integration/production branches, commands and provider safety rules. Copy the preflight script with `project-workflow.json`; run its fixture tests. Update CI working directories/Node/toolchain/lockfiles, and inspect the new project's tests before enabling CI. Never copy env files, tokens, customer data, remote project IDs or blindly reuse deployment approval. A new GitHub connector/CLI session needs that repository's authorization; these files cannot grant it.

Optional later additions: accessibility specialist after core flows stabilize; fulfillment/provider operator after manual shipping/email acceptance. Use security_responder for bounded dependency/advisory triage rather than another duplicate role. Avoid autonomous customer-service or marketing send agents until permissions, audit, recipient review and manual-send policy are ready.

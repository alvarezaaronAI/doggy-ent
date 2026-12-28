# Git, GitHub And Releases

## Current Baseline

Git root contains `doggy_ent_vue/`, which contains the application and this guide. Current integration is **dev-main**, not the older `dev` branch. Production source is **main**. Do not rename/delete branches to make a graph look cleaner. A future switch to `dev` needs an explicit coordinated decision covering default branch, CI, open PRs and deployment settings.

Initial audit on 2026-10-20: dev-main was at `ee26b6b`, origin/main at `b583b1f`, with identical content despite extra main merge history. The subsequent managed-release pass integrated PR #31 and fast-forwarded the stale local main. Current evidence, source SHAs and deployment state live in the [managed-release checkpoint](../work-checkpoints/2026-10-20-managed-releases.md), not these historical baseline numbers. A source comparison does not prove what is deployed.

## Owner-Authorized Managed Publication

On 2026-10-20 the owner explicitly asked the agents to complete merges when work is ready, keep primary local/GitHub branches synchronized, and acknowledged that main drives the existing Railway and Vercel website. For **this repository and those existing targets only**, the Git steward may commit/push scoped completed implementation, create/update its PR, merge into dev-main, create the release PR into main, and merge it after the gates below pass. The release operator verifies the resulting deployments. Do not ask for the same routine approval at every step.

This is a bounded standing instruction, not an unattended scheduler or permission to ship arbitrary changes. A newer request to inspect, explain, plan, preview, wait, or not commit/push/deploy overrides managed publication. Do not publish unrelated edits, open-ended experiments or incomplete work. Another agent cannot broaden the owner's scope.

Before either merge:

- Inspect the exact PR head, current base and complete target diff. Use merge commits and an expected-head-SHA guard; stop and re-evaluate if the source/base changes.
- Require applicable client/server Quality jobs to pass on the current PR revision, resolve blocking reviews/conflicts, and honor all required checks/reviews/protection. Never use an admin bypass or merge while checks are pending/failed.
- For main, inspect the entire dev-main-to-main release, existing hosting identities/branch configuration, startup effects and rollback. Missing high-risk device/provider/payment evidence blocks changes that depend on it; do not pretend generic CI proves it. Existing documented prelaunch limitations do not become a 1.0 launch acceptance.
- Shared DB migrations/data mutation, secrets/provider configuration, new paid resources, live emails/payments/shipments, legal-policy approval and the first 1.0.0 launch remain separate decisions. Stop for explicit approval where needed. Server startup currently runs migration deploy: verify no unexpected pending migration before a backend rollout.
- No force-push, hard reset, automatic stash, history rewrite, unreviewed branch cleanup or settings/protection changes. Preserve dirty/divergent work and report the blocker.

Git steward owns the single Git mutation stream, even when QA/release agents supply evidence. After integration/release, fetch and fast-forward clean local main and dev-main against their own upstreams, verify the active task branch against its remote, and record checks/deployment results in the handoff/checkpoint. Main and dev-main may have different merge commit SHAs while their file trees match. A release failure must be reported; never say a successful merge proves a healthy deployment.

Documentation-only post-release evidence can be merged into dev-main and included in the next website release. Do not repeatedly redeploy production merely to record a deployment's final IDs. Each primary branch must still match its own GitHub upstream; explain any integration-only documentation delta.

## Pre-1.0 UI Releases

The [production reconciliation rule](../../AGENTS.md#production-reconciliation)
also applies before 1.0. A successful direct upload is not release close-out.
Use a scoped release branch with a reviewed main PR, then a reconciliation
branch from current dev-main that merges the accepted main commit. Check the
resulting trees, not just the number of commits. Reuse the accepted version
for reconciliation; do not assign a second increment just for promotion.

While the live storefront is still prelaunch, ship reviewed, verified UI
updates to the official domain as they are ready. Do not hold completed UI
work for the 1.0 launch. Share screenshots of visible changes when the owner
cannot inspect the site. An explicitly requested preview-only pass still stays
private.

This is a release cadence, not an activation gate. The normal review, testing,
data safety, and protection rules still apply; a UI deploy does not turn on
public authentication providers, live payments, or automatic sends.
From 1.0 onward, hold ordinary feature and UI updates for a polished release
candidate. Urgent fixes still follow their approved hotfix path.

## Branches

| Purpose | Agent branch |
| --- | --- |
| Feature | `feat/pet-preferences` |
| Fix | `fix/cart-variant` |
| Urgent repair | `hotfix/login-regression` |
| Docs | `docs/privacy-inventory` |
| Refactor | `refactor/order-mapper` |
| Tests/maintenance | `test/checkout-recovery`, `chore/dependencies` |

The owner removed the codex/ prefix on 2026-10-20. `project-workflow.json` uses an empty default prefix. Historical commit/PR text is not rewritten; legacy names remain inspectable by preflight. Rename an existing published task only after checking its open PRs, merge/recovery references and hosting triggers. Do not create new copies of old work just for cosmetic graph changes.

Normal path: task branch -> PR -> dev-main -> reviewed release PR -> main. Use meaningful merge commits for integration/release PRs to preserve the visible branch graph the owner prefers. Squash is an alternative for noisy task history only when deliberately agreed; never manufacture empty branches/commits. Avoid long-lived release branches until needed. An approved hotfix can start from production, then must be reconciled into integration. Do not force-push shared branches.

## Decide On Every Request

Classify every new or resumed request before editing. Check the actual checkout; when resuming a task, check whether its PR is still open or already merged. Share the branch decision up front for implementation work.

| Request | Branch and publication decision |
| --- | --- |
| Question, status, review, plan, or read-only verification | No new branch, commit, or push unless the owner asks for a tracked change. |
| Same purpose, unmerged task | Reuse the task branch. Commit each coherent, verified change and push when it is ready and publication is in scope. Do not make an empty commit just to mark a prompt. |
| Different purpose, or new edits after the prior PR merged | Create a new named task branch from the freshly verified `origin/dev-main` before editing. Never add unrelated work to the old branch or resume a merged branch for new edits. |
| Dirty or unrelated checkout | Preserve it. Use a separate clean worktree for the new branch; do not silently mix, stash, or switch away from the existing edits. Name both locations in the handoff if they can be confused. |

Before the first push, check Git-triggered hosting for the branch. Block task-branch previews that would use the production API, even for docs-only work. Verify the guard on both storefront and Admin projects.

At close-out, report the task branch, commit SHA, whether it was pushed, PR/check status, merge target, and whether anything was deployed. For long work or ready changes held back by a gate, record the same information and the next action in the checkpoint. Keep each PR independently reviewable: an integration rollback normally starts with a reviewed revert of its merge commit. A Git revert is not a hosted rollback or a restoration of database or provider changes.

## GitHub Sync Close-Out

Fetch at the start of implementation and again after publication. For a completed task, verify the pushed task commit matched its GitHub branch and, after the merge, leave the active clean checkout on `dev-main` at `origin/dev-main`. Fast-forward clean primary branches only when safe, each against its own upstream, then run:

```bash
node scripts/git-preflight.mjs --sync-check
```

This fetches and exits nonzero on a dirty tree, missing/wrong upstream, branch behind/ahead, or a primary branch that does not match its own GitHub ref. It does not commit, push, discard edits, or release. Check the other visible Codex checkouts separately; one passing worktree does not make an old dirty checkout synchronized. Report exact branch/commit and what remains local. A change count against production `main` can represent work already pushed to `dev-main`; compare the checkout with its upstream before pushing or interpreting the count. Do not push stale or unverified edits to make that view empty, or merge to `main` to make the two branches match.

## Before Editing

From the application directory:

```bash
git status
git diff --stat
git diff --name-status
node scripts/git-preflight.mjs --fetch
```

Status reveals staged/unstaged/untracked work. Diff commands describe local changes; fetch updates remote-tracking references without merging files. Preflight reports current-task comparisons and a `primaryBranches` entry for local main/dev-main versus each branch's remote, including missing/ahead/behind/diverged states. It never fixes branches. Default inspection without `--fetch` labels refs cached. Fetch failures stop a fresh audit. `--check` exits nonzero for a dirty/protected/detached/stale task baseline or tracked sensitive filenames; primary-branch lag is reported separately and must be reconciled before publication close-out. Missing upstream on a new task branch is expected.

If clean and the verified integration baseline is correct, a **new** task may use:

```bash
git switch dev-main
git merge --ff-only origin/dev-main
git switch -c feat/pet-preferences
```

These are teaching examples, not commands to run inside an unfinished task. Stop on dirty state/divergence; understand file ownership first. Do not auto-stash (it can hide work), blindly pull or reset. A branch points to commits: it does not save uncommitted work, provider state, env files or the database. Worktrees isolate simultaneous tasks, not production data.

## Commit And PR Review

Use `<type>(optional-scope): short imperative summary`: feat, fix, hotfix, docs, refactor, chore, test, style. Prefer `fix:` for a hotfix commit even if its branch uses hotfix/. Formatting is style; visual/behavior changes are feat/fix. Explain outcome and why, not just 'updated files'.

For reviewed implementation covered by managed publication (or a separately authorized publication):

```bash
git add path/to/reviewed-file
git diff --cached --stat
git diff --cached
git commit -m "fix(cart): preserve selected product variant"
git push -u origin fix/cart-variant
```

Review content privately for secrets before publication; never paste a sensitive diff into chat/logs. Avoid `git add .` for mixed trees. Never commit env files or DB dumps. Filename preflight is not a complete secret scanner. Use the PR template; state What, Why, How, exact tests, screenshots without PII, risks, migrations and rollback. Open the PR against dev-main, not main, for ordinary work.

Commit, push, PR creation, merge and production deployment are distinct actions covered only within the scope above. A request to inspect/prepare is not permission to publish or merge. Do not store a personal access token in scripts. Use an already-authorized GitHub connector/CLI; ask for login through its secure flow if missing.

After a verified merge, fetch again, compare local/remote refs and fast-forward clean relevant checkouts. Leave the workspace on synchronized dev-main when a task is finished; create a new task branch before the next edit. Retain the task branch until review/recovery needs finish; do not advance it to unrelated main commits. If conflicts/divergence occur, report exact affected paths and agree on a plan; no hard reset or force push.

## Versioning

Application `VERSION` is the single product version. `0.1.0` was the unreleased
baseline, not a historical production claim. Leave package metadata alone.
The coordinator proposes the smallest increment at intake. The Git steward
checks it against current integration and release tags before merging. Explain
the user impact and choice in the PR and newest CHANGELOG.md entry.

| Change before launch | Decision |
| --- | --- |
| Small fix, visual or copy update, compatibility, runtime refactor, dormant prerequisite | Patch, e.g. 0.1.1 to 0.1.2 |
| New usable shopper or staff capability, or incompatible prelaunch contract | Minor, e.g. 0.1.2 to 0.2.0. Document compatibility and recovery. |
| Documentation, tests, CI-only changes, branch preview exclusions or a rebuild of identical source | No product increment. Track commit and artifact instead. |
| First real-customer release | Never automatic. Require explicit owner acceptance of [launch gates](../prelaunch/README.md) and a reviewed change to the guard for 1.0.0. |

Increment once per independent product change, including small ones. A PR
should ship one logical change; fixes before acceptance keep its number.
After launch use compatible fixes/features/breaking changes per
[SemVer](https://semver.org/). Never decrement a number to roll back.

From the application directory use
`npm run release:bump -- patch CE-018 "Explain the change and why"`
(or minor, with the actual task ID). Review the diff, then run
`npm run release:check -- <full-base-sha> dev-main`. Quality checks the
proposed merge against its base. If the base moves, fetch, reconcile the
next free version and repeat review. A promotion to main can carry several
already-reviewed increments; do not increment again for promotion.

Keep main, dev-main and purpose-named task branches stable. Use
`release/vX.Y.Z` for scoped releases and immutable annotated `vX.Y.Z` tags on
the exact accepted source, never on a different integration tree. Before
tagging, verify the live storefront footer and each affected deployment.
The footer identifies the built storefront, not other services. Local,
preview and dev-main test builds carry suffixes. Record the short and full
source IDs, QA, tag, hosted artifact per surface, previous good artifacts,
migrations, backups and rollback limits in the checkpoint. If an older
artifact must be restored, verify it first and release any fix under a new
number. Do not roll back data or provider settings by reverting code.

Initial setup created no tag or push. The [first publication checkpoint](../work-checkpoints/2026-10-20-first-agent-publication.md) records the later push; the managed-release checkpoint records the subsequent authority and merges. Neither turns an unreleased baseline into accepted 1.0 readiness. Main-triggered hosting can deploy after a merge; inspect branch/environment/provider settings first. GitHub preview deployments must not silently inherit production database access. `npm start` in server runs Prisma migration deploy, so it is not a status check.

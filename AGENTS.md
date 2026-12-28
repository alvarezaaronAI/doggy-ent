# Repository Entry Point

The application lives in `doggy_ent_vue/`. Read `doggy_ent_vue/AGENTS.md` and its required project documents before working. That guide governs this repository; do not duplicate its product/security rules here.

Reusable project agents live in `.codex/agents/`. The Git workflow skill lives in `.agents/skills/shop-git-workflow/`. See `doggy_ent_vue/docs/engineering/agents-and-workflow.md` for invocation and `doggy_ent_vue/docs/engineering/git-workflow.md` for the owner's bounded managed-publication authorization. Do not extend that authorization to database changes, provider sends, unrelated work, or another repository.

Use project subagent defaults for routine work. Reserve `systems_reviewer` (Astra) for a specific consequential cross-system question; do not run it alongside another agent answering the same question.

For every feature, fix or hotfix automatically apply the application's
[agent routing and Definition of Done](doggy_ent_vue/AGENTS.md#automatic-routing-and-definition-of-done).
The owner does not need to name agents. Apply this guide from current integration
even when preparing a scoped release from an older hosted baseline.

Production must be reproducible from `main`. An emergency release outside
`main` triggers the mandatory [production reconciliation rule](doggy_ent_vue/AGENTS.md#production-reconciliation)
immediately, before the next routine release.

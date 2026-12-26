## What
- Tracking ID, task branch, affected surfaces, acceptance criteria:
- Version before/after, reason and changelog (or non-product exemption):

## Why
-

## How
-

## Testing
- [ ] Agent assignments, independent QA verdict on the exact source, report and blockers.
- [ ] Fix reproduced and regression tested; UI before/after evidence or reason not applicable.
- [ ] Reuse, Blueprint, errors, Admin impact, flags, accessibility, performance, database and cost reviewed.
- [ ] Applicable client/server builds and test tiers passed (include commands/results).
- [ ] Customer/admin/guest behavior and ownership checked where affected.
- [ ] Desktop/mobile and screenshots included for UI changes, without customer data.
- [ ] No secrets, environment files, database dumps or provider tokens included.
- [ ] Handoff/checkpoint and relevant architecture updated.

## Risks And Rollback
- Source rollback plan:
- Database/provider effects (or none):
- Remaining manual checks:

## Release
- Environment, source/rollback refs, deployment evidence and activation status per surface:
- Target: `dev-main` for integration; gated release to `main` under bounded managed publication. List separate approvals for shared data, provider actions, paid resources and 1.0.
- Source/release version (if applicable):
- Migration/deployment approval needed (or none):

Use a title such as `feat(account): add optional pet preferences` or `fix(cart): retain selected variant`. Do not merge failing checks or mark unchecked work complete. Deleting source branches does not delete their merged history, but retain them until review/recovery needs are settled.

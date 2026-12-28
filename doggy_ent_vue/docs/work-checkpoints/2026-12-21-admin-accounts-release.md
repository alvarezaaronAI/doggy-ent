# Staff accounts: hosted release

Owner requested the live API and Admin changes only. Source PR 146, integrated
at 5b634c3. Preserve the old branded-email checkout. No direct release of
dev-main or main: the hosted baselines differ. No new paid resources,
automatic emails, credential changes, shared migrations or provisioning.

API from 6b5086a, Admin from 490f281. Rollback targets: protected Admin
dpl_CugVsuQkfDA6VPnwLRxxWZn3871X and API e5e3147a-fa3c-4bb3-ad30-ec9b421136bf.
Do not restore the old API after staff onboarding without reviewing staff
isolation first. Source rollback does not revoke accounts or invitations.

Preflight: existing private hosting and required staff gateway confirmed.
Existing production API deployment matches the Studio checkpoint. Isolated
API passed 990 tests. Release refs pushed: release/admin-accounts-api
651922d, release/admin-accounts-ui 69f4c27. The Admin release includes
matching server references for Blueprint checks but only client/admin/shared
are sent to Vercel. Corrected stale map expectations; client 908, gateway 15
passed. Two isolated browser sessions completed invitation, peer access and
replay denial. Disposable DB stopped. Production read-only preflight confirmed
all 30 checksums and five auth tables, with no migration pending.

Live: API e0fc42fb-9a19-49be-bd64-0b4bc91fa042 succeeded, postflight
matched. Promoted protected Admin dpl_34aUACX28198NF1e1tWd1VkfQwLb after
API smoke. The permanent Admin address serves the new deployment. Customer
web deployment dpl_AzwqoFmXPVaD8CKzLGejdC4tA3No did not change. Both
release branches are on GitHub; do not ship unrelated integration changes
to main. Use these scoped builds as the next hosted baselines.

Owner browser: directory loaded with Invite admin enabled. Vercel accepted
one approved website-only invitation and lists the recipient on the permanent
Admin domain. All deployments remain protected. No paid upgrade, team role,
app invitation, staff record or customer change. See [QA 016](../qa/runs/2026-12-21-016-admin-accounts-release.md).

Next: recipient confirms private site access. Owner issues the separate
store invitation in Operations and shares its one-time code privately.
Recipient acceptance and sign-in from that device remain unverified.

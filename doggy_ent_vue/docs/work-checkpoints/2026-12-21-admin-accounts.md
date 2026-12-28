# Admin accounts and invitations

Started from dev-main 05768ce on feat/admin-accounts. Owner requested a staff
directory and equal access for a co-admin. Do not create real accounts or
grant hosting access. Keep initial provisioning separate and public signup off.

Scope: Operations, existing staff gateway, invitation-only acceptance, customer
isolation, and Blueprint. Verify against disposable fixtures before publication.
No production migration, email, provider or live session operations.

Implemented: Operations directory, issue with password confirmation, pending
cancellation, private login acceptance and Blueprint. Existing Verification
storage only. Strengthened customer role checks on sign-in, session reads and
password recovery. First Chrome run with disposable PostgreSQL passed: two
independent staff sessions, reciprocal invite rights, wrong password, replay,
revocation and offboarding. Two database fixture runs used a task-only private
Unix socket. Final local checks including races, expiry, rollback and role
isolation passed at af634d242a63deb883383103ef4d4e32ec232005. Local database stopped.
See [QA 015](../qa/runs/2026-12-21-015-admin-accounts.md).

Publish through a gated dev-main PR only. A future approved release must
review all intervening main differences and startup migrations, verify the
private gateway and hosting protection, and release the API before the Admin UI.
The feature itself needs no database change. No operator or recipient provisioned.

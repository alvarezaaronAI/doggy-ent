# Admin System Blueprint

- Task branch: `feat/admin-system-blueprint` from `dev-main` at `39772b4`.
- Scope: protected local/private development only. No production source or
  deployment, cloud provisioning, provider configuration, or shared writes.
- First map: Storefront to order. Versioned node paths and replay steps.
- Existing Internal Issues ledger is the source for observed failures. Replays
  are local UI state only. No new analytics tracking or database migration.
- Git steward found no verified isolated hosted app/API/database; historical
  Vercel previews are not safe test targets. Keep both branch build guards.
- QA evidence and resumption instructions: [Run 002](../qa/runs/2026-12-02-002-system-blueprint.md).

## Private Local Acceptance

The development route is `/admin/system-blueprint` under Operations. Use the
ordinary local Admin sign-in; no new credentials are required for an existing
local staff account. Use the application's local API/DB startup and
`npm run dev:admin` in the client. To test capture, start the verified local
API with `SYSTEM_BLUEPRINT_DIAGNOSTICS=true`; do not set it in hosted
workspaces. Simulations work without capture. Observed issues require the
development API to confirm a local connected database.

The first private browser fixture used loopback only and a disposable staff
account. PostgreSQL accepted all 30 baseline migrations; this task adds none.
Actual checkout preview 503 populated a grouped case. Resolve and repeat
preserved the history and re-opened the case. Protected route, replay,
3D/fallback, narrow layouts and the shopper bag passed. Payment provider
behavior and hosted/private release remain separate gates. Reverting the
task source does not purge already-recorded private incident history.

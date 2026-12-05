# Recover The Admin Receipt Draft

- Reviewed the 22 edited and 9 untracked paths in the original
  `feat/branded-account-email` checkout at `0a3f3bc`. No unique
  commits; the later branded signup, reset, provider budget and shared
  account work supersede that draft. Do not stage, push or delete it.
- New branch `feat/admin-manual-receipt-draft` from `dev-main` `ca0b56f`.
  Port the external mail-app fallback for a reviewed, actual payment
  receipt only. Do not port legacy profile resend or replace account
  auth, rate limits, provider budgets, recovery or notification preferences.
- Both actions are opt-in. The mailto link contains one validated recipient
  and the subject only. Copy uses the already-rendered plain-text receipt
  and offers selectable text when clipboard access is blocked. No shop send,
  delivery record, telemetry, draft database or new API is introduced.
- Release only the existing protected Admin artifact from `a62c47a`.
  Prior live Admin rollback deployment: `dpl_3YQseUnbmD8wUseHD6cwEJKFDJTf`.
  Storefront, Railway, mail preferences, real sends and Stripe stay untouched.
- Independent QA caught stale saved-template types, preview expiry and
  strict mailbox handling. The fallback is now limited to the immutable
  built-in receipt and expires after 15 minutes.
- Admin release candidate source: `8a833319b3d6faff3fed4a277eaa493dece89e5b`.
  Exact Admin build and isolated desktop/mobile browser checks passed;
  see [QA run 008](../qa/runs/2026-12-05-008-admin-manual-receipt-draft.md).
- Pending: integration PR, CI and scoped Vercel promotion.

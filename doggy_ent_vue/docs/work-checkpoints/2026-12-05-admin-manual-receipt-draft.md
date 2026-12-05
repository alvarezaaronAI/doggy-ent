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
- Admin release source: `8a833319b3d6faff3fed4a277eaa493dece89e5b`
  on `release/admin-manual-receipt-draft`.
  Exact Admin build and isolated desktop/mobile browser checks passed;
  see [QA run 008](../qa/runs/2026-12-05-008-admin-manual-receipt-draft.md).
- [PR #110](https://github.com/alvarezaaronAI/doggy-ent/pull/110) merged
  into `dev-main` at `20278b482cf4371f3a799748eab83c6ede7c345d`.
  Client and server Quality passed on the exact PR head. Local primary
  branches matched their GitHub upstreams; `main` did not change.
- Promoted Admin deployment `dpl_GSLPZ5TehZ3g9w7dq7nxoX1GerrJ`.
  The regular Admin alias points to this Ready deployment. Signed-out
  Orders and Blueprint both return a Vercel sign-in redirect. Read-only
  authenticated fetch verified the Admin app shell and new Orders bundle.
  No shared database, provider or deployment protection settings changed.
- Staff smoke check: open an order in Admin, preview and review the built-in
  payment confirmation, then expand **Use your mail app**. Native mail
  client behavior and sending were not exercised on the live site.

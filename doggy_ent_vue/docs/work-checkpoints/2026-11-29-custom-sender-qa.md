# Custom Sender QA

Date: 2026-11-29 Pacific. Worktree: `feat/verified-customer-signup`. Follow-up to
the [verified signup](2026-11-28-verified-customer-signup.md) and
[signup-to-order QA](2026-11-29-signup-to-order-qa.md) checkpoints.

## Provider Setup

- The owner purchased `chaseandevie.com`. On the existing Vercel DNS zone, add
  only the three Resend-generated records for `notify.chaseandevie.com`:
  `rsend.notify`, `send.notify`, and `resend._domainkey.notify`. Public DNS
  resolved them and [Resend shows Verified](https://resend.com/domains/dd637046-f49e-45f8-aa29-6f1f3dbcfb9a).
- The tested sender is `accounts@notify.chaseandevie.com`. Open/click tracking
  and inbound receiving were not enabled. No storefront domain, hosting plan,
  production service configuration, customer account or key was changed.

## Verification

- One signup in disposable Postgres (29 existing migrations) invoked the actual
  Better Auth callback and the branded Resend template. Resend marked the
  original and one replacement link Delivered to the approved Gmail address.
  The first local process stopped before its link was confirmed; no other mail
  was sent. The replacement's branded action had no tracking redirect and
  pointed only to the isolated storefront. Apple Mail and the connected Gmail
  search did not find this specific custom-sender message, so inbox placement
  was not independently confirmed.
- Browser sign-in was denied while pending. The replacement link required
  explicit confirmation and removed its proof from the address. Better Auth
  stored exactly one verified user; subsequent sign-in created a session and
  loaded Account Overview. The storefront also offered a direct return to the
  shop. The live Better Auth dashboard did not receive this disposable user.
- Fixed the verification view when a link opens in a tab already on the same
  verification page. Browser QA used a fake proof to confirm it was removed
  from the address, reached the confirmation control without a reload, and
  was rejected by the server when submitted. No extra email was sent.
- Final `npm test`: 836 client and 921 server tests passed. Client
  `npm run build:storefront` and server `npm run build` passed; the latter
  regenerated Prisma 6.16.2. No schema change. Diff whitespace and Markdown
  relative-link/fence checks passed.
- Stopped the task-owned services, removed only their disposable database, and
  kept the Resend delivery result available. Provider/DNS work is recorded here;
  credentials, verification proofs and environment values stay out of Git.

## Publication

- Git Steward recorded the implementation and checks in local commit `312044d`.
  The primary branches matched their own GitHub upstreams at preflight. The
  dirty `feat/branded-account-email` worktree was left untouched.
- No push or PR. Railway's PR environments are off. The storefront Vercel
  project has Automatic builds and the same `VITE_API_URL` variable in Preview
  and Production, so a feature push could expose a preview pointed at the live
  API. Do not use the checkout or create accounts in an unisolated preview.
  No hosting settings were changed to bypass this. The same constraint applies
  to a docs-only push unless its build is verifiably skipped.

## Next

Before Git Steward pushes and opens a PR, verify that preview builds are disabled
for the affected branches or use an isolated API. Then require exact-head
Quality before merging into `dev-main`. Customer sending and verification
enforcement remain off. Before activation, verify the final HTTPS button from a
hosted test, confirm dashboard visibility in its matching environment, and
confirm guest checkout. No storefront address or Vercel plan change is required
to publish the code.

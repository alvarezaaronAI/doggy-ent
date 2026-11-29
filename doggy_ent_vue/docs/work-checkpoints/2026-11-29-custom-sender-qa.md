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
- Stopped the task-owned services, removed only their disposable database, and
  kept the Resend delivery result available. Provider/DNS work is recorded here;
  credentials, verification proofs and environment values stay out of Git.

## Next

Git Steward audited the task and primary branches. Publish only reviewed scope
after checking preview isolation and exact-head Quality; primary worktree edits
to the earlier branded-email experiment must stay untouched. Customer sending
and verification enforcement remain off. Before activation, verify the final
HTTPS button from a hosted test, confirm dashboard visibility in its matching
environment, and confirm guest checkout. Do not switch the storefront address
or upgrade Vercel as part of this test.

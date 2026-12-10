# Approved Policies And Google Sign-In Release

- The owner approved the reviewed Chase & Evie Co. preview policies and
  asked to make them live. Only Privacy and Terms have an effective date
  (December 9, 2026); the current [draft review record](2026-12-09-google-policy-pages.md)
  preserves the earlier approval gate. Scope excludes real sales, new
  shipping terms, migrations, mail changes and Admin UI.
- Production branch `release/google-sign-in-policies` selects the reviewed
  public Google implementation and policy pages from integration without
  merging unrelated changes. `feat/publish-google-policies` records the
  same publication date in integration. The exact production merge subject
  is `feat(auth): release Google sign-in policies` on first parent
  `8ac4e571d5160b45de4fe2319890855a4d884d0d`; Admin must stay on its
  previously protected artifact.
- After both reviewed hosting artifacts are healthy, verify that the
  [Privacy Policy](https://chaseandevie.com/privacy) and
  [Terms of Service](https://chaseandevie.com/terms) render with the
  effective date, are linked from the official homepage, and require no
  sign-in. Google is off at this milestone.
- Use the approved canonical links in the official Google project.
  Verify the exact authorized callback, domain ownership, Google scope
  and publishing/branding status. Only then enable both public switches
  from the [reviewed candidate](2026-12-09-public-google-sign-in.md).
  If Google requires owner verification or review, report it and keep
  the button unavailable until that gate clears.
- No OAuth test account, purchases, or production email runs. Read-only
  browser checks may confirm public discovery and the shared form.

## Google Domain Ownership

- On December 10, 2026, the owner approved adding one apex TXT record for
  Google ownership verification. Added it in Vercel and confirmed all
  prior DNS records were preserved. Keep this record in place.
- Search Console reported **Ownership verified** by DNS and opened the
  `chaseandevie.com` domain property with the account that manages the
  production Google Auth Platform project.
- Audience still showed **External / Testing** with **Publish app**
  available. Publishing the OAuth app and reviewing/publishing its
  branding are separate from proving domain ownership. Neither was done.
- The public auth readiness check succeeded without advertising Google.
  No deployment, credential, customer account, or payment change.
  Next: finish Google publishing and branding, then enable the matching
  Vercel and Railway settings and run a real sign-in and checkout return.

## Production App And Branding

- The owner approved publishing and activation. The official Google
  project changed to **External / In production** on December 10, 2026.
- Google verified the brand, then confirmed the published Chase & Evie
  branding is shown to users. Verification Center said data access review
  was not required because the app requests no sensitive or restricted scopes.
- Activation uses the same reviewed application revision
  `1dc6bdb1552a965645da8e05932cddf1cfc7ef9d`, with no source changes for
  the live storefront or API. Before rollout, the current Railway API had
  exactly 29 migrations and reported no pending migrations at startup.
  Production API had no staged changes or pilot variables and already had
  the server-only Google credential names and trusted gateway identity.
- Rollback baseline: storefront `dpl_CSefCotTx5AWuvc6dQ63ZkRhXoSG`,
  Railway API `d42c3707-be19-43e7-a0d6-6372b762be81`.
  Change only the production storefront transport and API public mode;
  leave Admin, dev, database, email, and payments as they are.

## Storefront Activation

- Set only the production Vercel storefront's server-side
  `CUSTOMER_GOOGLE_PUBLIC_TRANSPORT`. Promoted the staged, verified
  storefront `dpl_58u6GH3HthJRSWrTVUKvuNHagAJo` to the official alias.
  Its generated hostname did not advertise Google.
- Applied only `CUSTOMER_GOOGLE_MODE` and `CUSTOMER_GOOGLE_ORIGIN` on
  the production Railway API. The same source revision succeeded as
  `f86d6739-2181-4b1f-ba7f-68d4a0f28e5c`. The earlier 29-migration
  preflight and exact source comparison were used; no database migration
  or restoration was requested. Credentials stayed in Railway.
- Canonical readiness returned 200 and offered Google. The old Vercel
  hostname and direct Railway readiness returned 200 without Google.
  One official OAuth start returned the exact registered HTTPS callback,
  basic identity scopes and a state/PKCE challenge. No consent was granted,
  no Google account was signed in, and no new customer was created.
- Verified the live button in Account and the shared Checkout dialog.
  Closing the dialog returned to guest checkout with the bag unchanged.
  The protected Admin alias was unchanged. No payment or email was sent.
- Remaining acceptance: owner signs in with a Google account in a normal
  browser, signs out and back in, then tries the checkout return with a
  bag and non-payment details. Do not mark this complete based on discovery
  or authorization start alone.
- Quick cutoff: restore the Google-off Vercel artifact. For full rollback,
  turn Railway public mode off in the same release, then remove the
  storefront transport from future builds. Confirm all hosts omit Google
  after rollback. See the [public-mode notes](2026-12-09-public-google-sign-in.md).

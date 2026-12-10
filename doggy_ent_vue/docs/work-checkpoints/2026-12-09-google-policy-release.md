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

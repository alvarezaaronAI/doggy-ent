# Checkout Verification Return

Date: 2026-11-29 Pacific. Branch: `feat/verified-customer-signup`. Follow-up to
[signup screen review](2026-11-29-signup-screen-preview.md); no hosted publish,
deployment, migrations on shared data, provider sends or payment action.

## Behavior

- Checkout signup and resend preserve an allowlisted checkout destination. The
  verified screen offers **Sign in & return to checkout**; standard account
  signup keeps its storefront return. Guest checkout stays available.
- The draft is encrypted in the originating browser, bound to the new account's
  email and bag, redeemable once by that verified signed-in account for 30
  minutes. A separate browser/device can still verify and return to checkout
  but does not get the bag or unsaved details from the original browser. An
  expired or unavailable browser draft cannot block sign-in.
- Restore the allowlisted contact/shipping fields and a still-available standard
  or priority delivery method. Do not restore delivery notes, payment, promos,
  consent, or old quotes. Do not write to the account profile. Price, rate and
  payment recovery stay separate. Expired ciphertext cannot be read by this
  flow and is removed on the next checkout visit or when a new draft replaces
  it. The one-time restore is not a general checkout autosave.
- If a shopper edits any address field before restore, the draft leaves the
  entire address and delivery selection alone. Resend from an invalid-link
  screen preserves only the checkout route, not the draft key: that form lets
  the shopper enter a different recipient. A resend inside the original
  checkout dialog keeps its key only for the original signup address.

## Verification And Next

- Local browser on the real build and existing disposable Postgres: added a
  fixture product, entered unsaved contact/address, selected Priority, signed
  up, opened the branded test email in an independent tab, verified, signed
  in and landed at Checkout. Bag, contact, shipping address and still valid
  delivery choice returned. Original-tab delivery notes were left in place.
  Repeated after closing the original checkout tab; bag/address/phone/Priority
  returned. Verified the link kept only checkout routing and opaque fragments,
  and that the storefront scrubbed the fragments.
- QA Engineer audited draft scope and ran 477 existing client checks. New
  regressions cover same-browser matching, expired/tampered draft, different
  account or bag, no duplicate signup while preparing, safe fallback and
  route context preserved in real Better Auth signup/resend. Full client
  (842) and server (922) tests and both builds passed. Local results are not
  hosted evidence.
- Try the local [storefront](http://127.0.0.1:5226/#shop) with
  **Checkout Preview Bites**, a new `@example.test` address and
  [test inbox](http://127.0.0.1:5226/preview-inbox). PID was 90316 on loopback
  port 5226; confirm identity before stopping. Same isolated fixture from the
  prior preview, no real mail or charge.
- Before publication, preserve the existing Vercel preview isolation gate.
  Hosted HTTPS/inbox, Better Auth dashboard and real-device acceptance remain.
  Live customer email and verification enforcement stay off.

# Google Sign-In Policy Pages

## Scope

- The owner approved the public operator name Chase & Evie Co. Keep the
  existing business contact. Do not infer legal registration, an address,
  market commitments or store-opening approval from that name.
- The existing `/privacy` and `/terms` now cover current account data,
  Google identity, its processing and storage, sign-in providers,
  cookies, requests, and use of the preview site. Terms do not create
  sale, delivery or refund promises for the future shop.
- The existing shared Account and Checkout form links to
  `/privacy#google-sign-in` when the Google option is available. The link
  opens in a new tab to preserve typed details and the bag. Home footer
  links and the contents on the other information routes are retained.
- Both documents still render as drafts. The new per-page effective date
  controls the banner and draft-only metadata. No user data, payment,
  Admin functionality, DNS, Google Cloud setting or auth availability
  changed.

## Verification

- Local storefront build and 1,052 client tests passed. The focused
  checks cover draft/effective rendering and metadata, the Google data
  section, and the disclosure link in both forms with fixture readiness.
- Local browser: the privacy anchor lands on the intended section, both
  routes have a visible contact and Privacy/Terms are navigable from
  the footer or section navigation. No horizontal overflow at observed
  1,707 px and 520 px; the latter was the width the in-app browser
  actually used. This is not a native phone or live Google sign-in test.

## Owner Approval And Rollout

1. Have the owner review the exact Privacy Policy and Terms, confirm the
   listed mailbox is monitored for privacy requests, and confirm the
   scope of provider access, retention and deletion. Have qualified
   counsel review jurisdiction-specific obligations where needed.
2. Set the approved effective date on the two reviewed pages only.
   Verify public HTTPS access, homepage footer links, and the sign-in
   notice. Keep the other policy pages in review and do not enable sales.
3. Add the exact canonical URLs `https://chaseandevie.com/privacy` and
   `https://chaseandevie.com/terms` in Google Cloud Branding. Verify domain
   ownership and Google's status before [public activation](2026-12-09-public-google-sign-in.md).
   See [Google Branding requirements](https://support.google.com/cloud/answer/15549049),
   [Google User Data policy](https://developers.google.com/terms/api-services-user-data-policy)
   and [California's privacy-policy guidance](https://oag.ca.gov/privacy/facts/online-privacy/privacy-policy).

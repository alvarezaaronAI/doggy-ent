# QA 012: Google Pay visibility

Scope: storefront only. Commerce review traced the Admin switch, confirmed
total and browser checks. Release review confirmed the existing public
artifact and isolated scope. No payment or merchant account changes.

| Check | Result |
| --- | --- |
| Before | Public checkout preview returned a total; Stripe reported no eligible button in clean Chrome, with the card fallback still visible. |
| Candidate | Loaded the locally built storefront in isolated Chrome with the same public test configuration and preview API. Stripe rendered Buy with GPay at 1280 and 390 px, dimmed until checkout details are complete. No wallet confirmation or order requests. |
| Automated | 1,081 client tests and 11 Admin-host tests passed. Combined and storefront-only builds passed. Includes Google-only readiness, both disabled-method cases, fallback, test and normal merchant labels. |
| Device acceptance | Not run. Reopen the official checkout in Safari and Chrome on a supported device. Check the sheet name and cancel before paying. Actual orders and automatic refunds still need isolated wallet acceptance. |

See [scope and rollback](../../work-checkpoints/2026-12-16-google-pay-visibility.md).

Public recheck passed at 390 and 1280 px in fresh Chrome sessions on the
official site. Stripe rendered the Google Pay control after the quote, inside
a 56 px express frame. It stayed inert with the contact and shipping details
empty, with the card form below. Readiness confirmed test payments and the
canonical Google sign-in origin. No actual device approval, charge or refund.

# QA 010: Private Provider Setup And Blueprint

## Passed

- Stripe, read-only verification: the existing test key pair matched Chase
  and Evie Sandbox. After an isolated HTTPS checkout passed access, mode
  and destination checks, Stripe registered only that Sandbox domain.
  A second read confirmed enabled, non-live, Apple Pay active and Google
  Pay active. No live Stripe settings were changed.
- Protected HTTPS checkout in a clean Chrome profile accepted synthetic
  contact/delivery details and rendered the wallet section and card fallback.
  This profile reported no eligible wallet. Browser verification made no
  payment/checkout write requests; the isolated DB had zero orders and users
  and unchanged fixture stock before it was removed.
- Admin build, static Blueprint preview, and 158 focused schema, coverage
  and layout tests passed. Playwright verified four sign-in and wallet
  walkthroughs at 1440 and 390 pixels, nonblank canvas pixels, changing view
  on orbit, no horizontal overflow, and no outbound requests. No new Vue card
  or live telemetry was introduced.

## Not Verified

- Real Google OAuth on a private dev client. The in-app browser connector did
  not make an authenticated Cloud Console session available. No OAuth client,
  project, credential, consent or customer account was created for this run.
- Real Apple Pay or Google Pay authorization, order creation and refund.
  Stripe domain activation alone does not test an eligible native device.
  No payment, refund or order was created, and no mail or fulfillment ran.
- Apple sign-in is a deferred walkthrough only. No provider, credentials or
  callback were added.

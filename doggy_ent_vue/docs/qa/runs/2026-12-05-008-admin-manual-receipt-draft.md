# QA 008: Admin Manual Receipt Draft

## Scope

Reviewed payment-receipt fallback in Admin Orders. No storefront, auth,
provider, data model or notification preferences change. Independent QA
reviewed the browser handoff, template trust and no-send boundary.

## Results

- Client `npm test`: 1,023 passed, including 15 receipt cases. The Admin
  release candidate built with `npm run build:admin`.
- Browser at 1440 px and 390 px: signed in with disposable Better Auth
  staff fixtures, opened an order, previewed the built-in receipt and
  reviewed it. The mail link held only the recipient and subject. The
  plain-text copy and clipboard-denied fallback both worked.
- Changing the template or removing review invalidates the fallback.
  The test advanced the clock past 15 minutes and both actions disappeared.
  The Preparing email was not eligible.
- The checks issued zero send requests, created zero delivery records and
  changed no order. A loopback-only PostgreSQL fixture applied all 30
  migrations. Its data and local processes were removed afterward.

The browser did not launch a native mail app or send a message. External
drafts remain outside the shop's audit log; check receipt activity before
sending one manually.

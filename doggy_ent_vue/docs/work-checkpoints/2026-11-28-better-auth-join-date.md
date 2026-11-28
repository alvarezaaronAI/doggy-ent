# Better Auth Dashboard And Customer Sessions

The connected Better Auth overview returned account previews but showed
invalid dates. The Users page threw a browser RangeError after a successful
Railway list-users request. The deployed response filter traversed all
objects, converting a real Date to an empty object before JSON encoding.

The date repair serializes Dates to ISO strings before traversing objects.
Token and password redaction remain in place. Regression tests cover nested
user/session records and native signup, logout, fresh sign-in and session
through the real auth engine with an isolated in-memory database. No
database migration, account edit, provider setting or key change is needed.

On customer email signup and sign-in, the storefront gateway forwards the
original, bounded browser User-Agent. In Vercel production, it can pass a
country hint alongside a platform workload identity proof. Railway pins
the intended Vercel team, project and production environment, verifies the
signature and claims, then sets only country/name on the Dash event. It
uses no new long-lived credential, no raw IP forwarding, city, browser
fingerprinting, new schema field, or historical backfill. Missing or
invalid proof leaves country unknown without stopping account access.
An independent review flagged that a rewrite did not demonstrate proof
isolation. The final path uses an opt-in direct Vercel-to-Railway fetch for
signup/sign-in only, forwards only customer session cookies in the response,
never follows redirects or retries a submitted credential request, and
retains the previous rewrite when the flag, country or proof is missing.

The screenshot's Sign-ins gate requires Infra 0.4.18+. Both client and
server are pinned to 0.4.19, which aligns with Better Auth/core 1.7.7 and
Better Call 1.4.0. The attempted 0.4.31 update pulled a conflicting core/
Better Call pairing; no force or legacy peer override was used. No activity
tracking, managed auth, MFA or other schema-changing feature was enabled.

Admin > Customers > customer detail > Active sessions allows staff to
refresh the list of active sessions or confirm sign-out of all sessions.
The existing customer-only target guard is enforced at the server and
database, and revocation and the staff audit record are one transaction.
Session IDs, tokens, raw browser strings and IPs are never returned to the
CMS. Existing suspend/reactivate, verification and reset actions remain.
No account deletion or impersonation added.

## Verification

- Server build/Prisma generation, 912 server tests, 827 client tests, three
  client builds and 7 standalone staff-gateway tests passed. Isolated
  real-engine Better Auth signup/sign-in produced mock Dash events with
  verified country and browser, no IP/city/proof, and unknown country
  without verification. After the direct transport hardening, 77 gateway
  and 37 focused server tests passed. No outbound provider calls or real emails.
- IAB and disposable loopback PostgreSQL: created a fixture customer, opened
  its local staff record, verified the Chrome session and timestamps,
  confirmed revocation, verified customer redirected to sign-in, and
  signed back in to see a new session in CMS. Staff remained signed in.
  Layout had no overflow at desktop and the browser's 520px narrow minimum.
  No production or existing local customer was modified.

## Release Gate

Work is isolated on `fix/better-auth-join-date` from GitHub `dev-main`; the
dirty `feat/branded-account-email` checkout is untouched. Do not include
that checkout in publication. Wait for the owner to approve the non-secret
`CUSTOMER_AUTH_LOCATION_VERCEL_IDENTITY` Railway setting and
`CUSTOMER_AUTH_LOCATION_ENABLED` Vercel opt-in. Neither changes a key. Verify
existing deployment preflight, exact PR CI and release revision, then
confirm Joined/Users and Sign-ins in Better Auth. The owner will create a
new account locally and live. Verify one real hosted event only after
their sign-in; ordinary local development has no Vercel country, and the
isolated fixtures do not prove the hosted runtime issues a proof or captures
the expected metadata. Check the live response never returns a proof header.
Do not create, backfill or delete production customers, revoke their
sessions, send emails or change existing keys as part of this release.

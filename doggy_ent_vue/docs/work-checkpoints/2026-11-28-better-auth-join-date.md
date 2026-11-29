# Better Auth Dashboard And Customer Sessions

## Latest Release Pass

The owner approved disposable hosted testing followed by production only after
it passes, using dummy accounts. npm's stable releases are Better Auth/core
`1.7.29` and Infra `0.4.31`. The new lockfiles install without forced peer
resolution after removing the stale auth-only lock entries. The Dash event
fixture now tests the endpoint actually used by Infra 0.4.31.

An empty Railway project `doggy-auth-check-1128` (`2f6bdfeb-b133-46fe-b0eb-69fa5140314f`),
test environment `f6d331f9-574e-4913-8f01-be14e52f49f7`, service `52325653-f098-4a47-97aa-414938fc59e8`,
and separate Vercel project `doggy-auth-check-1128` (`prj_0SRygQ3znb73sdu5Q8RHdz8N5EDr`) are owned by this test.
They are isolated from the production projects and use only a memory adapter,
mock Dash events, and disposable account data. Temporary source is assembled
from the candidate transport files plus the fixture driver in
`/tmp/doggy-auth-hosted.DEPuv6`. Local Vercel env files were excluded.
Cleanup: the temporary Vercel project was deleted, and Railway accepted
scheduled deletion of the temporary project and stopped its deploy. The
scheduled-deletion email is expected and does not refer to `artistic-gentleness`.

Hosted acceptance passed: the real Vercel workload proof was verified on all
five sign-in requests. Local egress received 200, 200, 200, 429; Railway
egress through the same Vercel URL got 200 and independently reloaded its
session. Two upstream shopper addresses were verified (not retained or
printed). Fixture signup and session reload returned a valid ISO Joined
date. The Infra mock recorded email method, browser and country with no
raw IP, city or proof; private relay headers were not returned. The fixture
used disposable memory-only data, not a live dashboard or shared database.
Full local suites passed (915 server, 828 client, 7 Admin gateway), as did
server/Prisma and all three client builds. A second dummy account created
by the old app on disposable PostgreSQL retained its ID, original Joined
date, old password and existing cookie under the new package versions.
The new app could also issue, reload and revoke a new session; response
tokens stayed redacted. A fresh read-only production preflight found 29
of 29 checksums match with no pending migration. No customer records, keys
or schema changed.

## Production Release

Integration [PR 81](https://github.com/alvarezaaronAI/doggy-ent/pull/81)
and release [PR 82](https://github.com/alvarezaaronAI/doggy-ent/pull/82)
passed their exact-head Quality runs (46230558545 and 46230665925). Main
`1580ad6ecc5680a7b8018901dec82d412d74f5b0` went live on
Railway `d83c52de-152e-431b-91ba-83b4cc08f1c9`, Vercel storefront
`dpl_7Pyb7HiKjh1qdqgGhqQxdJsMujbN` and protected Admin
`dpl_4DNVoLoZV2Tbr5Hv9huM265aukVe`. Existing public aliases point to those
builds. Railway reported no pending migrations. Backend health, storefront
signup load and auth readiness returned 200; Admin retained its sign-in
redirect for an anonymous request.

Applied only the owner-approved Railway workload identity setting and
storefront flag. The production Better Auth dashboard visibly reported
v1.7.29 Online. Recent Users no longer showed Invalid Date, the outdated
Infra and IP-header warnings were absent, and Sign-ins loaded normally.
The chart had no events in its selected period; a fresh live sign-in
from the owner's test account is still needed to confirm a real dashboard
event. The hosted fixture tested mock analytics only. Leave optional
database joins off. No live dummy signup, account/session edit, key
rotation, provider send or schema change was performed by automation.

The old deployments remain rollback points. To pause the verified relay,
disable the Vercel flag and redeploy the storefront. There is no schema
rollback. The test URLs no longer serve traffic.

## Original Findings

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

## Earlier Release Gate (Superseded)

Work is isolated on `fix/better-auth-join-date` from GitHub `dev-main`; the
dirty `feat/branded-account-email` checkout is untouched. Do not include
that checkout in publication. [Draft PR 81](https://github.com/alvarezaaronAI/doggy-ent/pull/81)
passed exact-head Quality on `90374e9`. The owner approved the non-secret
`CUSTOMER_AUTH_LOCATION_VERCEL_IDENTITY` Railway setting and
`CUSTOMER_AUTH_LOCATION_ENABLED` Vercel opt-in, then asked to check the local
evidence and the dashboard warnings before release. No settings, PR merges,
keys, customer data or live source have changed since that approval.

Read-only preflight: production has 29 applied migrations, whose exact
checksums match all 29 release files. No pending migration. Railway health
and public storefront auth readiness both returned HTTP 200. Fresh local
evidence with the real auth engine and pinned Infra showed a valid
`2026-11-28T18:13:15.086Z` Joined timestamp after fresh signup and sign-in,
Safari from a fixture iPhone User-Agent, US from a signed fixture, and
unknown location without proof even when conflicting headers were supplied.
Normal loopback signup has no production geo signal and sends no live Dash
events. Do not confuse the isolated fixture with hosted acceptance.

### Shopper IP Fix And Earlier Acceptance Plan

The IP warning is separate from country metadata. Railway's public edge
sees the connecting proxy. With the approved flag, Vercel's sign-in/signup
gateway now sends the platform client address over the same private
server-to-server request as the workload proof. It does this even if country
is unknown. Railway verifies the pinned workload before the two throttles,
removes the raw relay metadata, and overwrites its internal normalized
address. Both Express and Better Auth use that address for their respective
limits; unverified traffic uses the existing origin-peer fallback. Staff
limits and existing accounts/keys remain untouched, and the dashboard
receives no raw IP in the new account-entry event. No schema changes.

Isolated loopback HTTP tests used two signed fixture networks through the
same proxy peer. Separately for real Better Auth and Express, network A
received HTTP 429 and network B still signed in with a session cookie.
Unverified requester-supplied addresses could not select another bucket.
Server build/Prisma generation, 915 server tests, 828 client tests, the
three client builds and 7 staff-gateway tests passed. The independent
follow-up reviewer could not complete this revision, so no new cross-system
approval is claimed.

Hosted acceptance still requires two real networks over a production-shaped
Vercel/Railway test path: verify real workload proof and platform client IP,
exhaust network A's fixture limit and verify B can sign in and reload, and
check proof/address are absent from browser response headers and new Dash
event IP fields. Use a temporary isolated test API with disposable accounts
and no production DB/keys, only after the owner explicitly approves any
new hosting usage. Configure the test workload/environment for the test
API only; never trust preview traffic in live Railway. No hosted staging
or production operation has started. Keep live flag off until that passes.
Do not allowlist raw client forwarding headers or disable either limiter.
The Better Auth core update and optional joins remain separate.

Once verified, apply the authorized non-secret settings on existing targets,
verify exact release CI and deploy commit, then confirm Joined/Users and
Sign-ins. The owner will create the live test account. Check the resulting
event and that no proof header appears in the browser response. No production
account creation/deletion by the agent, historical backfill, session edits,
email sends or key changes.

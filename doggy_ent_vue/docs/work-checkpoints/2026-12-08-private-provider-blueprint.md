# Private Provider QA And Blueprint

- Source baseline: synchronized `dev-main` at `a2c7eb2`; task branch
  `feat/blueprint-sign-in-and-wallets`. Source integration only. No hosted
  production deployments, keys, database access, plan changes, Apple sign-in
  implementation or migration.
- Inventory found no existing isolated hosted storefront/API/database.
  Vercel has the storefront and Admin projects; the other accessible
  Railway project has no services. No existing storefront preview was used
  as a test target.
- Created a task-owned loopback PostgreSQL instance, applied 30 migrations,
  seeded one fictional product and used a Basic Auth protected temporary
  HTTPS tunnel. Anonymous checkout returned 401, Admin returned 404 even
  with fixture credentials, and the protected payment configuration showed
  Sandbox enabled. No production database or credentials were copied.
- Read-only verification matched the existing ignored local Stripe key pair
  to Chase and Evie Sandbox. Registered its exact checkout hostname in that
  Sandbox, not live Stripe. Both Stripe wallet statuses returned active.
  Domain registration is not evidence of a native wallet payment or refund.
- A Google Cloud project/client is not yet configured. The signed-in Google
  Cloud Console was not accessible in this session. Next: use a dedicated
  testing Cloud project and Web OAuth client, with a dev-only exact callback
  and the secret supplied directly to the isolated API, not chat or Git.
  A loopback-only test can use
  `http://localhost:55773/api/customer-auth/callback/google` once configured
  as the actual origin. Do not register a production callback for this test.
- Next wallet gate: eligible native wallets on supported devices, one
  authorized Sandbox purchase per wallet, verify each wallet type and linked
  order in Stripe/Admin, then refund those exact Sandbox payments and check
  reconciliation. Do not substitute the 4242 card or a server-created intent.
- The temporary checkout, tunnel and PostgreSQL instance were stopped; the
  fixture data and access credential were removed. The Sandbox payment
  domain registration remains. Restart and recheck the protected checkout
  at the exact registered host before scheduling native-device tests.
- See [QA run 010](../qa/runs/2026-12-08-010-private-provider-blueprint.md).

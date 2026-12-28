# Private OAuth Setup And Wallet QA

## Status

- Source baseline: `dev-main` at `cb97675`. Task branch:
  `docs/private-oauth-provider-requirements`. Only docs and task-branch
  Vercel deployment guards change; do not merge into or deploy production.
- Google works against a simulated provider in the previously verified
  isolated fixture. The signed-in Google Cloud Console was not accessible
  from this chat's browser controls. No Google project or client was created
  during this pass and real Google sign-in has not been verified.
- See the [previous private provider checkpoint](2026-12-08-private-provider-blueprint.md)
  for Stripe Sandbox domain registration and the retired temporary fixture.
  No wallet order or refund was attempted in this pass.
- [Apple sign-in requirements](../architecture/auth-roadmap.md#sign-in-with-apple-deferred)
  are documented only. No enrollment, billing or Apple configuration.

## Next: Google

1. Select or create a dedicated development project (for example,
   `Chase and Evie Dev`). In [Google Auth Platform](https://console.cloud.google.com/auth/overview)
   configure Branding with the owner-controlled support and developer contact
   addresses. Set Audience to External and keep the publishing status Testing.
   Add the owner as a tester if the console requests it; do not use Google's
   test-user list as a substitute for local network isolation.
2. Under Clients, create a **Web application** client. Add exactly
   `http://localhost:55773/api/customer-auth/callback/google` as its
   authorized redirect URI; do not add a production URL. Leave
   Authorized JavaScript origins empty for this server-side redirect flow.
   Review that only `openid`, `email`, and `profile` are requested. See
   [Google's web server OAuth setup](https://developers.google.com/identity/protocols/oauth2/web-server).
3. Use a new loopback-only test storefront and API with a disposable
   database. Make `http://localhost:55773` the actual origin and set
   `CUSTOMER_GOOGLE_ORIGIN` to match. Supply `GOOGLE_CLIENT_ID` and
   `GOOGLE_CLIENT_SECRET` directly to the isolated API. Do not paste them
   into chat, commit them, or change Railway/Vercel production variables.
   Keep mail mocked and payments off for these sign-in tests.
4. Sign in with the owner's Google account in the test browser, confirm a
   verified customer session, then sign out and return using the same account.
   Test starting at checkout with a bag and shipping draft, safe return
   after consent, cancel/retry, no automatic linking of an existing password
   account, and guest checkout. Record verified behavior before wallet QA.

## Then: Stripe Sandbox Wallets

1. Recreate the isolated checkout and verify that the exact registered
   HTTPS hostname is protected, the local database contains only dummy data,
   and the API confirms Sandbox mode. Keep outbound email, live payment,
   actual shipping, and public Admin access off.
2. With an eligible device/browser and test wallet, have the owner authorize
   one Apple Pay order and one Google Pay order. Confirm the wallet type,
   successful payment, and exactly one matching Admin order for each. Card
   fallback is not proof of either wallet.
3. Refund only those two Sandbox payments. Verify the Stripe results and
   automatic Admin reconciliation via signed webhook delivery without using
   manual Sync. If delivery is not configured or does not pass, record that
   gap separately from the provider refund. Tear down the temporary
   checkout and test data after the evidence is recorded.

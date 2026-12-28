# QA 014: Disabled Apple sign-in and linking

Lead verification on feat/apple-account-linking. No delegated QA result was
available. [Checkpoint](../../work-checkpoints/2026-12-16-apple-account-linking.md).

| Journey | Evidence | Result |
| --- | --- | --- |
| Existing account | Better Auth memory adapter, simulated Google consent and signed Apple responses using an ephemeral key. Explicit linking and returning sign-in reuse one verified customer. | Pass |
| Account safety | No signup, implicit email merge, relay mismatch, wrong audience, deactivated login, provider token storage or welcome email. | Pass |
| Browser and API | Test-only Express, injected test gateway verifier and mocked upstream. Missing proof, expired session, spoofed internal header, wrong callback origin, duplicate inputs and untrusted redirects fail. | Pass |
| Shared UI | Server-rendered standalone and checkout entries with and without gates. Isolated Playwright Chrome 390 x 844 using built assets and fixture APIs: off, sign-in, profile and connected. No page errors or horizontal overflow. | Pass |
| Actual Apple consent | No membership or private key. Native linking, provider cancellation, cookie behavior and real checkout return were not certified. | Blocked |

Local npm test results: client 1,084, server 989 (5 skipped), Admin 11 passed.
Production storefront and Admin builds and server generation passed. Existing
large Admin chunk warning. The Studio and Blueprint inventory checks passed.
No customer, staff, payment or hosted database changes in this task.

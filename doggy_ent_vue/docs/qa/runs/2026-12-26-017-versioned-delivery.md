# QA 017: CE-017 versioned delivery

Baseline fe9773f. [Checkpoint](../../work-checkpoints/2026-12-26-versioned-delivery.md).
Git steward checks source history, release operator checks hosted identities,
security responder reviews Apple gates, QA engineer covers layout. Lead owns
test fixtures, commands, rollbacks and publication. No real Apple consent,
payments, customer records or emails. Target: prelaunch storefront and API,
not Admin. Candidate release/v0.1.1 at 66a9975b9ba536796ccbdaca94b41dab17588c4a.

## Local acceptance

- Git steward verified the separate hosted histories and #145 integration.
  Release operator matched 212 storefront source files to the previous
  deployment. Do not publish unrelated dev-main changes. See checkpoint.
- QA-017-01 (medium, fixed): in a fresh browser open sign-in with either
  Apple return value and no saved flow. Previously a stray query could show
  a false error or displace Google. Two regression cases failed first and
  now pass. Security review requires explicit Apple activation gates in
  [auth roadmap](../../architecture/auth-roadmap.md). Never enable from this run.
- Customer experience reviewed shared Account, Profile, checkout, footer
  and guest paths. Pass. A previously started Apple journey can still show a
  return message until expiry; not a new journey while disabled.
- Independent QA: Playwright/Chrome against the rebuilt release storefront
  with mocked readiness. Pass at 320, 390 and 1440 px, no overlap or overflow.
  Policy links share the version row at 390/1440; the existing second line
  at 320 is no taller. Keyboard focus and policy, Account and home links pass.
  Google visible, Apple absent on Account and checkout; Escape returns focus
  and bag survives reload with reduced motion. Local evidence: v011-footer
  captures at all three widths; v011-before-footer at 390 and 1440 from
  the permanent domain. No user data included.
- Release client: npm test 869 passed; production build:storefront passed.
  Entry JS gzip 108.98 to 109.43 kB, no new version request. Existing footer,
  no new routes or Blueprint journey for the label. No new data collection,
  staff access, checkout logic or paid services. Inactive Apple path only.
- Release server: Prisma generate and npm test with a disposable local
  PostgreSQL fixture: 993 passed, none skipped. Recorded production read-only
  migration preflight in checkpoint. No data rollback needed.
- Integration: combined, storefront and Admin builds passed (Admin bundle
  size warning); client tests passed; Admin gateway 18 passed. Four version
  policy tests and comparison against fe9773f passed.
- Docs curator checked routing, checklist, versioning, links and PR guidance.
  Reconciled the CI inventory and clarified protection and approval wording.

## Hosted verification

- GitHub #148 Quality client/server passed, including version tests and PR
  base comparison. Isolated CLI fixture prepared 0.1.2 from 0.1.1, then
  correctly refused to overwrite pending edits. No product bump for evidence.
- API succeeded before storefront promotion. Before and after the switch:
  health OK, nonempty products, public checkout and anonymous session 200,
  Google ready, Apple absent. Anonymous Admin API 403, Admin website 302
  to protection, previous Admin deployment unchanged.
- Production Playwright/Chrome 390 and 1440: footer v0.1.1 aligned with
  Privacy, Terms, Cookies and Accessibility; no horizontal overflow. Fresh
  sign-in with a stray Apple return kept Google visible without Apple UI,
  alert or page error. Local captures v011-live-footer-390.png and
  v011-live-footer-1440.png. No issue remaining in the approved scope.

## Limits and follow-up

No real Apple login, device Safari, payments or provider writes tested.
No commerce, new personal-data capture or unresolved cross-system design
decision in the active path; no additional specialist review needed for those.
Before future activation, assign security and data review for provider binding
and retained credentials. Owner approval and device evidence still required.
See the [release checkpoint](../../work-checkpoints/2026-12-26-versioned-delivery.md)
for the separate host identifiers, fallback and exact release source.

# System Blueprint

## What It Is

Admin > Operations > System Blueprint is an interactive map of how the actual
application works. A non-developer should be able to pick a shopper action,
follow what goes out and comes back, identify the broken step, and hand the
right file or incident to a developer. The dark dotted canvas, orbitable
nodes, directional paths, and ordered text replay present the same graph.
Nodes identify real Vue, client-state, API, service, provider and data sources.

The first blueprint covers the storefront bag, checkout quote, recovery-enabled
payment, verified order finalization and scoped receipt read. The seven replay
scenarios include successful actions and three controlled failures. They use
only local state: no API request, provider call, order, or error record is
created by a replay. The payment walkthrough does not describe the legacy
signed-proof path or certify a provider or hosted environment.

The second blueprint covers [signup and verification email](../../client/src/domains/admin/blueprint/data/account-verification.json).
It distinguishes sender readiness, pending signup, provider acceptance, inbox
arrival, explicit ownership confirmation, separate sign-in, and the optional
same-browser checkout return. Six replays include sender unavailability,
unconfirmed delivery, an expired link, and a generic resend response.
They do not send emails, create customers, or record incidents. Separate
account recovery and staff access maps cover password reset and the optional
Better Auth dashboard connection.

The [customer sign-in map](../../client/src/domains/admin/blueprint/data/account-social-sign-in.json)
follows the shared Vue form through the Vercel customer gateway and Railway
auth ingress to Better Auth OAuth, verified session creation, and return to
account or checkout. Replays include cancellation, same-tab guest return, and
a mode mismatch that stops a callback before it reaches OAuth. The release
replay distinguishes published documents and Google Cloud setup from the
independent Vercel and Railway enablement gates. It is a dated release record,
not a live readiness check. Apple sign-in is
a deferred design walkthrough using existing boundaries for reference, not
a provider, endpoint, or implemented replay of an Apple request.

The [shop information map](../../client/src/domains/admin/blueprint/data/storefront-guide.json)
shows the effective Privacy Policy and preview Terms alongside the four
remaining information drafts. It models reading the Google disclosure
without starting OAuth and handing off a privacy request to the shopper's
mail app without sending it. Coverage links Privacy and Terms to both maps.

The [Stripe wallet map](../../client/src/domains/admin/blueprint/data/checkout-wallets.json)
has separate Apple Pay and Google Pay replays in the same checkout
component. It distinguishes the reviewed server total, confirmation,
verified order, cancellation/card fallback, and separately gated recovery
and refund reconciliation. A registered Sandbox domain is not proof of a
native wallet payment. Neither map enables services or changes site settings.

The [first-visit and product loading map](../../client/src/domains/admin/blueprint/data/storefront-startup.json)
starts at the Home route, restores the browser bag, and follows published
content and the product catalog to the API and PostgreSQL. Giving starts
after the initial product request settles. Eight replays distinguish success,
an empty catalog, product failure and retry, fallback presentation, and
Giving failure, continuity and independent retry.

The [Giving campaign detail map](../../client/src/domains/admin/blueprint/data/giving-campaign.json)
follows a story link to a public slug lookup. Three replays cover the
published page, a missing or unpublished campaign, and temporary failure
with retry. The normal storefront behavior is unchanged.

## Coverage Inventory

**Coverage** lists each named storefront, account and Admin route from the
actual route tables, including the private Blueprint route. Service files
are inventoried from client/server `services/` directories; the Integrations
category names the current external providers and hosting/data boundaries.
Pages are grouped by Storefront, Account, and Admin. Each preview uses the
Blueprint's dark dotted canvas, with named cards and short descriptions in
the page's header, navigation, main content, sidebar and footer.
Conditional states and optional sections appear below the default layout.
Checkout places its summary above the form in narrow previews and beside
it in wide previews. Home uses the bundled default section order.

Mapped cards open the exact graph node; cards without their own node offer
the page's related maps. Source paths stay in the map inspector, not the
preview cards. Page search can still match a widget by name or source path.
The previews contain no photos or storefront UI replicas. They do not mount
real storefront components, load CMS data, or call the backend or providers.

Click a map name next to a covered entry to open its replay library.
**Not mapped** means no current map documents the entry, not that it is down.
The simulation library groups maps into Storefront and checkout, Customer
account, and Admin. It covers the source inventory, including configuration
branches that may be disabled or only available in local development or
Stripe Sandbox. It is not an inventory of live settings or a health check.

The map, simulation, and Coverage filter dropdowns share the Blueprint
palette and an opaque option list. Their grouping and selection behavior
stay the same across desktop and mobile. The rest of the workspace,
including the canvas, does not change when a dropdown is restyled.

For added, renamed, or removed service files, run
`node client/scripts/sync-blueprint-services.mjs --write` from the application
root and review the diff. The test compares the committed file list to source
and route inventory to Vue Router. Integration entries are maintained
deliberately; a map explicitly names which integrations it documents.
Being referenced by the same source file does not make a separate
integration mapped.

## Simulation Preview

Run `npm --prefix client run build:blueprint-preview` to create a static
Build Output API v3 package in a new temporary directory. It reuses the
same Vue maps, 3D scene, and route-derived coverage, but excludes the Admin
shell, authentication, Observed issues, and live transports. The package
has no functions, API rewrites, or environment file access and sets
`connect-src 'none'`. The standalone build remains useful for isolated
review, but it is not required to use the hosted Admin page.

The live Admin Operations menu opens `/admin/system-blueprint` inside the
staff-authenticated workspace. The dedicated Admin production build uses
the same simulation-only module aliases as the standalone Preview: built
coverage metadata and no live incident reader. The storefront and combined
production builds do not include the Blueprint route or view. Local
development retains its local incident mode. Real-data tracking remains a
separate rollout.

The owner approved the first hosted Preview strictly as a prelaunch
simulation on the existing protected Admin project, not as the Admin CMS.
See the [deployment checkpoint](../work-checkpoints/2026-12-03-blueprint-storefront-startup.md#hosted-preview).
For later uploads, verify the plan for the intended use. Preserve Vercel
Authentication and keep Preview off production aliases, provider access
and customer data. Do not change project protection or the hosting plan.

## Versioned Contract

- Source: [storefront-to-order.json](../../client/src/domains/admin/blueprint/data/storefront-to-order.json).
- Contract: [blueprint.schema.json](../../client/src/domains/admin/blueprint/data/blueprint.schema.json),
  [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12).
- Each map has a version, stable ID, route templates, optional route IDs
  for disambiguating identical templates, optional integration IDs, source-file nodes, typed
  directed edges and named scenarios. A node can list related files and a
  stable diagnostic key. Layout slots are presentation data for each width.
- Distinguish imports/dependencies from actual runtime transfers, responses,
  browser storage, navigation and provider interactions. A grouped edge is
  explicitly described as a logical boundary; do not infer runtime behavior
  from an import. The source manifest is not a database schema or a telemetry feed.
- CI validates the manifest, real source paths, unique slots, graph references
  and simulation stops. When routes/providers move, update their maps in the
  same PR. Use separate maps for different domains instead of a single graph
  full of unrelated connections.

## First Observed Signals

Observed issues read from the existing protected Internal Issues API only after
the backend confirms a local database. Capture is restricted to development,
an explicitly enabled `SYSTEM_BLUEPRINT_DIAGNOSTICS`, and a verified loopback
database target. The first three boundaries are quote failure, checkout
recovery payment preparation failure, and failure to finish a verified order.
Expected invalid inputs are excluded; a conflict while saving an already-paid
order is actionable. No production instrumentation is enabled.

Cases group by stable operation/route and retain first/last seen times,
occurrence counts, and recent events. A resolved case stays in history and
reopens on recurrence. The page refreshes the local history while the observed
view is visible. The display describes recorded observations, not proof a
service is healthy; uninstrumented nodes remain unknown.

Record only fixed summaries, templated routes, status, timestamps and, when
available, an already-verified account reference. Raw requests, addresses,
emails, card details, credentials, tokens, stacks and provider payloads are
not collected. Guests are not identified. Write attempts are locally limited
per operation and must not delay or change the checkout response. Client-only
failures, external availability checks, order linking and incident retention
are not yet implemented. Linked account IDs in event metadata are local test
data only until a retention/deletion and access policy is implemented.

## Roadmap

1. Keep route/service coverage current on every PR. Document new or changed
   flows against the actual source and add a replay without making provider
   calls. Do not mark incomplete coverage as verified behavior.
2. Add bounded traces at transaction, browser/API, worker and provider
   boundaries. Propagate opaque request/correlation IDs and link authorized
   order or customer records only when support needs them. Centralize capture
   to avoid duplicate incidents from the same error across catch blocks.
3. Add aggregate starts, completions, failure rate and latency by widget or
   journey, with a retention policy. Consider distinct daily sessions only
   after privacy/consent review and without fingerprinting or a per-person
   activity ledger. Do not reuse support case data as behavioral analytics.
4. Provision and verify a truly isolated, authenticated hosted dev stack
   before exposing any real observations. Hosted Admin Blueprint remains
   simulation-only; production data, credentials and providers are off-limits.

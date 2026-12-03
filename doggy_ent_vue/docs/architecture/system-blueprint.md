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

## Versioned Contract

- Source: [storefront-to-order.json](../../client/src/domains/admin/blueprint/data/storefront-to-order.json).
- Contract: [blueprint.schema.json](../../client/src/domains/admin/blueprint/data/blueprint.schema.json),
  [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12).
- Each map has a version, stable ID, route templates, source-file nodes, typed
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

1. Before 1.0, add a route/service inventory and update map coverage on every
   PR. Expand to account/Better Auth/Resend, catalog and marketing, shipping/
   Shippo, Admin refunds and operations, then policy and error pages. Treat
   remaining routes as unmapped; do not fabricate edges.
2. Add bounded traces at transaction, browser/API, worker and provider
   boundaries. Propagate opaque request/correlation IDs and link authorized
   order or customer records only when support needs them. Centralize capture
   to avoid duplicate incidents from the same error across catch blocks.
3. Add aggregate starts, completions, failure rate and latency by widget or
   journey, with a retention policy. Consider distinct daily sessions only
   after privacy/consent review and without fingerprinting or a per-person
   activity ledger. Do not reuse support case data as behavioral analytics.
4. Provision and verify a truly isolated, authenticated hosted dev stack
   before shipping this there. Deployable Vite builds currently reject
   Blueprint modules; production data, credentials and providers are off-limits.

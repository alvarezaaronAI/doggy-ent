# Batch Planner

## Data And Posting

- `RawMeatReceipt` records a supplier, lot, receive date, meat category,
  original net weight, remaining weight, and purchase cost in cents.
- `ProductionBatch` records confirmed input, finished, packed and retained
  weights, labor, packaging and other costs. Linked input rows consume receipt
  weight and its original cost. Output rows snapshot SKU, size, quantity,
  full cost and catalog price. An archived/deleted catalog variant does not
  rewrite past costs.
- The server normalizes the posting payload before hashing it. Replays from
  the same admin with an identical request ID and body only return the saved
  result. Reuse with different data is rejected. The browser keeps the same
  request while retrying an unknown outcome in the open workspace.
- One serializable PostgreSQL transaction saves the batch, decrements raw
  balances and increments the existing `ProductVariant.inventory` counters.
  It uses the same SKU ordering as checkout. No changes to checkout, existing
  catalog price writes, orders, fulfillment, payments or email.
- The launch slice supports one meat type and one finished product per batch
  with up to 12 receipt lines and 12 SKU sizes. If the product declares an
  exact supported protein, it must match. It supports only net meat input,
  not recipes, additives or formulas.

## Cost And Yield

Weights are normalized to integer milligrams; cents are conserved when a
receipt is consumed across several batches. After discards, meat, labor and
other costs are allocated by measured packed and retained weight. Packaging
is allocated across packed bags by count. Retained unpacked output has a
recorded weight and cost but is not sellable and cannot yet be reused as an
input. Discarded weight equals finished minus packed minus retained.

`BatchYieldWeighIn` tracks a batch without posting inventory. Staff record the
net raw weight, meat type, and an optional lot or batch reference before work
starts. They find the saved row later and record the net finished weight before
packing. Zero is a valid finished measurement. Start and finish record their
own timestamp and staff ID. An unconfirmed start can be retried in the same
browser tab after reloading. A completed record cannot be overwritten in v1.

For each meat, the planner computes two separate rates, each from its five most
recent records: completed weigh-ins (finished divided by raw) and posted batches
(packed plus retained divided by raw). The ratio is calculated from summed
weights, not an average of batch percentages. Unfinished weigh-ins do not count.
The planner defaults to usable yield when it exists and otherwise to the
before-packing rate. Staff can choose either measured rate or enter their own.
Planning uses the exact measured ratio rather than the rounded display value.
Before-packing estimates show how many bags the batch could make before packing
loss and do not project a margin. Catalog sales value is not net sales or
business profit.

## Release Boundaries

First release scope is receiving, planning and confirmed production. It is
not order-level COGS, lot picking, restocks, receiving corrections, overhead,
accounting/valuation policy, or a replacement for the existing availability
counter. Products preserves batch-linked SKU IDs and rejects stale absolute
stock edits. Manual inventory edits are not posted production records. Read limits:
first 100 open receipts, first 200 eligible SKUs, and
the latest 25 receipts and batches. The weigh-in screen lists up to 100 unfinished
records and the latest 25 completed records. The route requires the existing
staff gateway and active staff session; costs never enter storefront responses.

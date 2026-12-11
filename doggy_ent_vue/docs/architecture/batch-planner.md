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

The planner uses measured yield from the latest posted batch of the selected
meat as a starting point only. Its planning cost conservatively assigns
the full estimate to whole bags. Catalog sales value assumes those bags
sell at the current list price, not net sales or business profit.

## Release Boundaries

First release scope is receiving, planning and confirmed production. It is
not order-level COGS, lot picking, restocks, receiving corrections, overhead,
accounting/valuation policy, or a replacement for the existing availability
counter. Products preserves batch-linked SKU IDs and rejects stale absolute
stock edits. Manual inventory edits are not posted production records. Read limits:
first 100 open receipts, first 200 eligible SKUs, and
the latest 25 receipts and batches. The route requires the existing staff
gateway and active staff session; costs never enter storefront responses.

# Batch Yield Weigh-Ins

## Implemented

- Admin > Operations > Batch Planner > Weigh-ins saves net raw meat and later
  net finished meat independently of inventory posting. Optional lot
  references and staff-attributed timestamps identify each run.
- Completed observations update the weight-weighted rolling estimate for
  Chicken, Beef, or Lamb. Usable yield from posted stock is a separate rate.
- The System Blueprint includes a recording and planning simulation. It
  does not create records.

## Verified In Local Development

- Applied the additive migration to disposable loopback PostgreSQL fixtures.
- Real PostgreSQL checks covered idempotent starts, concurrent completion,
  invalid measurements, and unchanged raw and SKU balances. Review also
  caught the need to use exact ratios near whole-bag boundaries and
  distinguish before-packing estimates from sellable output.
- In the Admin browser, a raw weigh-in survived reload. Two Beef batches
  (5 lb to 32 oz and 10 lb to 48 oz) produced 33.33% in the planner.
- Client tests: 1,065 passed. Server tests: 976 passed, plus the five opt-in
  cases passed against real PostgreSQL. Admin gateway tests: 10 passed.
  Storefront and Admin builds and the migrated Prisma schema comparison passed.

## Pending Hosted Release

Neither the combined Batch Planner and weigh-ins feature nor its migrations have
been applied to production. Before release, obtain approval for the intended
database, take a private backup, and verify migration status and the exact target.
Apply the pending Batch Planner and weigh-in migrations before promoting the
matching API and Admin. Smoke-test staff access and Blueprint without posting
inventory or changing live SKU counts.

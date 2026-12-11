import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createBatchPlanner } from '../../../src/domains/production/services/batchPlanner.service.js'
import { createBatchPlannerStore } from '../../../src/domains/production/repositories/batchPlanner.repository.js'

const fixtureUrl = process.env.BATCH_PLANNER_FIXTURE_URL
const actor = 'fixture-admin'
let db, planner, store, variant, larger
const receiptBody = () => ({ requestId: randomUUID(), meat: 'CHICKEN', supplier: 'Fixture supplier', lot: 'Fixture lot',
  receivedOn: '2026-12-11', receivedMg: 10000, purchaseCents: 500 })
const job = receiptId => ({
  requestId: randomUUID(), confirm: true, inputs: [{ receiptId, usedMg: 10000 }],
  outputs: [{ variantId: variant.id, packedMg: 3500, bags: 3 }], finishedMg: 4200, retainedMg: 500,
  packagingCents: 30, laborCents: 75, otherCents: 0,
})

describe.skipIf(!fixtureUrl)('batch planner with disposable PostgreSQL', () => {
  beforeAll(async () => {
    const target = new URL(fixtureUrl)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname)
      || !/^\/batch_planner_fixture(?:_[a-z0-9]+)?$/.test(target.pathname)) throw new Error('Use a dedicated loopback batch planner fixture.')
    db = new PrismaClient({ datasourceUrl: fixtureUrl })
    const [identity] = await db.$queryRaw`SELECT current_database() AS db`
    expect(identity.db).toBe(target.pathname.slice(1))
    store = createBatchPlannerStore(db)
    planner = createBatchPlanner(store)
    const token = randomUUID()
    const product = await db.product.create({ data: { name: 'Test Chicken', slug: 'fixture-' + token, protein: 'Chicken',
      sellingMode: 'INVENTORY_LIMITED', status: 'DRAFT', variants: { create: [
        { sku: 'TEST-' + token, size: '3 oz', price: 1050 },
        { sku: 'TEST-LARGE-' + token, size: '6 oz', price: 1900 },
      ] } }, include: { variants: true } })
    variant = product.variants.find(row => row.size === '3 oz')
    larger = product.variants.find(row => row.size === '6 oz')
  })

  afterAll(async () => { await db?.$disconnect() })

  it('creates one receipt under concurrent replay and rejects changed data with the original key', async () => {
    const body = receiptBody()
    const results = await Promise.all([planner.receive(body, actor), planner.receive(body, actor)])
    expect(results.map(row => row.replayed).sort()).toEqual([false, true])
    expect(await db.rawMeatReceipt.count({ where: { id: body.requestId } })).toBe(1)
    await expect(planner.receive({ ...body, purchaseCents: 750 }, actor)).rejects.toMatchObject({ statusCode: 409 })
    expect(await db.rawMeatReceipt.findUnique({ where: { id: body.requestId } })).toMatchObject({ purchaseCents: 500, remainingMg: 10000 })
  })

  it('rolls back both stock changes if a late batch insert fails', async () => {
    const { receipt } = await planner.receive(receiptBody(), actor)
    const body = job(receipt.id)
    const before = await db.productVariant.findUnique({ where: { id: variant.id } })
    const broken = createBatchPlanner({ ...store, transaction: work => store.transaction(tx => work({
      ...tx, addBatch: (data, inputs, outputs) => tx.addBatch(data, inputs, outputs.map(row => ({ ...row, costCents: -1 }))),
    })) })
    await expect(broken.post(body, actor)).rejects.toThrow()
    expect(await db.productionBatch.count({ where: { id: body.requestId } })).toBe(0)
    expect(await db.rawMeatReceipt.findUnique({ where: { id: receipt.id } })).toMatchObject({ remainingMg: 10000 })
    expect(await db.productVariant.findUnique({ where: { id: variant.id } })).toMatchObject({ inventory: before.inventory })
  })

  it('allows only one batch to use the last meat, preserves recorded costs and does not replay stock', async () => {
    const { receipt } = await planner.receive(receiptBody(), actor)
    const bodies = [job(receipt.id), job(receipt.id)]
    const before = await db.productVariant.findUnique({ where: { id: variant.id } })
    const results = await Promise.allSettled(bodies.map(row => planner.post(row, actor)))
    expect(results.map(row => row.status).sort()).toEqual(['fulfilled', 'rejected'])
    expect(results.find(row => row.status === 'rejected').reason.statusCode).toBe(409)
    const winner = bodies[results.findIndex(row => row.status === 'fulfilled')]
    const batch = results.find(row => row.status === 'fulfilled').value.batch
    expect(batch.outputs[0].costCents + batch.retainedCostCents).toBe(605)
    expect((await planner.post(winner, actor)).replayed).toBe(true)
    expect(await db.rawMeatReceipt.findUnique({ where: { id: receipt.id } })).toMatchObject({ remainingMg: 0 })
    expect(await db.productVariant.findUnique({ where: { id: variant.id } })).toMatchObject({ inventory: before.inventory + 3 })
    expect(await db.productionBatchInput.count({ where: { receiptId: receipt.id } })).toBe(1)
  })

  it('posts two sizes from two lots, and replays the same logical post in a different line order', async () => {
    const { receipt: a } = await planner.receive(receiptBody(), actor)
    const { receipt: b } = await planner.receive({ ...receiptBody(), lot: 'Alternate lot' }, actor)
    const body = job(a.id)
    body.inputs = [{ receiptId: a.id, usedMg: 5000 }, { receiptId: b.id, usedMg: 3000 }]
    body.outputs = [{ variantId: variant.id, packedMg: 1900, bags: 2 }, { variantId: larger.id, packedMg: 1700, bags: 1 }]
    const { batch } = await planner.post(body, actor)
    expect(batch.meatCostCents).toBe(400)
    expect(batch.outputs.map(row => row.bags).sort()).toEqual([1, 2])
    expect(batch.outputs.reduce((sum, row) => sum + row.costCents, batch.retainedCostCents)).toBe(505)
    expect((await planner.post({ ...body, inputs: [...body.inputs].reverse(), outputs: [...body.outputs].reverse() }, actor)).replayed).toBe(true)
    const workspace = await planner.getWorkspace()
    expect(workspace.receipts.find(row => row.id === a.id)?.remainingMg).toBe(5000)
    expect(workspace.receipts.find(row => row.id === b.id)?.remainingMg).toBe(7000)
    expect(workspace.variants.find(row => row.id === larger.id)?.inventory).toBe(1)
  })

  it('persists a pending weigh-in across loads and never changes lot or catalog inventory', async () => {
    const { receipt } = await planner.receive({ ...receiptBody(), meat: 'BEEF' }, actor)
    const initialStock = await db.productVariant.findUnique({ where: { id: variant.id } })
    const before = await planner.getWorkspace()
    const form = { requestId: randomUUID(), meat: 'BEEF', rawMg: 20000, reference: 'Fixture weigh-in' }
    const starts = await Promise.all([planner.startWeighIn(form, actor), planner.startWeighIn(form, actor)])
    expect(starts.map(row => row.replayed).sort()).toEqual([false, true])
    await expect(planner.startWeighIn({ ...form, rawMg: 30000 }, actor)).rejects.toMatchObject({ statusCode: 409 })
    const pending = await planner.getWorkspace()
    expect(pending.openWeighIns.find(row => row.id === form.requestId)).toMatchObject({ rawMg: 20000, measuredAt: null })
    expect(pending.yieldByMeat).toEqual(before.yieldByMeat)
    await expect(planner.finishWeighIn(form.requestId, { finishedMg: 21000 }, actor)).rejects.toMatchObject({ statusCode: 400 })
    const completed = await Promise.allSettled([8000, 9000].map(finishedMg => planner.finishWeighIn(form.requestId, { finishedMg }, actor)))
    expect(completed.map(row => row.status).sort()).toEqual(['fulfilled', 'rejected'])
    expect(completed.find(row => row.status === 'rejected').reason.statusCode).toBe(409)
    const weight = completed.find(row => row.status === 'fulfilled').value.weighIn.finishedMg
    expect((await planner.finishWeighIn(form.requestId, { finishedMg: weight }, actor)).replayed).toBe(true)
    const after = await planner.getWorkspace()
    expect(after.finishedWeighIns.find(row => row.id === form.requestId)).toMatchObject({ finishedMg: weight })
    expect(after.openWeighIns.some(row => row.id === form.requestId)).toBe(false)
    expect(after.yieldByMeat.find(row => row.meat === 'BEEF').beforePacking.samples).toBeGreaterThan(0)
    expect(await db.rawMeatReceipt.findUnique({ where: { id: receipt.id } })).toMatchObject({ remainingMg: receipt.receivedMg })
    expect(await db.productVariant.findUnique({ where: { id: variant.id } })).toMatchObject({ inventory: initialStock.inventory })
  })
})

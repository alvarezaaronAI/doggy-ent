import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { calculateBatchPlan, centsFromDollars, receiptUseCost, splitBatchCents, summarizeMeasuredYield, weightInMg } from '../../../../shared/operations/batchEconomics.js'
import { readBatch, readReceipt } from '../../../src/domains/production/validators/batchPlanner.validator.js'

describe('batch costing and request validation', () => {
  it('plans in both directions using net weight without rounding up bags', () => {
    const fillMg = weightInMg(3, 'oz')
    const plan = calculateBatchPlan({ inputMg: weightInMg(5, 'lb'), yieldPercent: 40, fillMg, targetBags: 20 })
    expect(plan.bags).toBe(10)
    expect(plan.leftoverMg / 28349.523125).toBeCloseTo(2)
    expect(plan.requiredMg / 453592.37).toBeCloseTo(9.375)
    expect(calculateBatchPlan({ inputMg: 0, yieldPercent: 40, fillMg, targetBags: 20 }).requiredMg).toBe(plan.requiredMg)
    expect(calculateBatchPlan({ inputMg: 2000, yieldPercent: 101, fillMg })).toBeNull()
  })
  it('preserves all pennies as a receipt is split and as costs are allocated to SKUs', () => {
    const receipt = { receivedMg: 300, remainingMg: 300, purchaseCents: 100 }
    expect([300, 200, 100].map(remainingMg => receiptUseCost({ ...receipt, remainingMg }, 100))).toEqual([33, 34, 33])
    expect(splitBatchCents(100, [1, 1, 1, 0])).toEqual([34, 33, 33, 0])
    expect([weightInMg('Infinity', 'g'), weightInMg(1, 'kg'), centsFromDollars('1.001')]).toEqual([null, null, null])
  })
  it('learns a weighted yield without using unfinished or impossible records', () => {
    const estimate = summarizeMeasuredYield([
      { rawMg: 10000, finishedMg: 5000 }, { rawMg: 30000, finishedMg: 9000 },
      { rawMg: 90000, finishedMg: null }, { rawMg: 10000, finishedMg: 20000 },
    ])
    expect(estimate).toEqual({ samples: 2, rawMg: 40000, finishedMg: 14000, percent: 35 })
    expect(summarizeMeasuredYield([{ rawMg: 10000, finishedMg: 0 }])).toMatchObject({ samples: 1, percent: 0 })
    expect(summarizeMeasuredYield([{ rawMg: 10000, finishedMg: null }])).toBeNull()
  })
  it('uses the exact measured ratio at a whole-bag boundary rather than the display percentage', () => {
    const measurement = summarizeMeasuredYield([{ rawMg: 3000000, finishedMg: 1000000 }])
    expect(measurement.percent).toBe(33.33)
    expect(calculateBatchPlan({ inputMg: 3000000, yieldPercent: measurement.percent, fillMg: 1000000, targetBags: 1, measurement }))
      .toEqual({ finishedMg: 1000000, bags: 1, leftoverMg: 0, requiredMg: 3000000 })
  })
  it('rejects duplicates, invalid dates, unconfirmed posts and unbalanced weights', () => {
    const requestId = randomUUID(), receiptId = randomUUID()
    const request = { requestId, confirm: true, inputs: [{ receiptId, usedMg: 1000 }],
      outputs: [{ variantId: 'fixture-a', bags: 2, packedMg: 400 }], finishedMg: 500, retainedMg: 100,
      laborCents: 0, packagingCents: 20, otherCents: 0 }
    expect(readBatch(request).data).toMatchObject({ inputMg: 1000, packedMg: 400 })
    expect(() => readBatch({ ...request, inputs: [...request.inputs, ...request.inputs] })).toThrow(/only once/)
    expect(() => readBatch({ ...request, outputs: [...request.outputs, ...request.outputs] })).toThrow(/only once/)
    expect(() => readBatch({ ...request, finishedMg: 499 })).toThrow(/finished weight/)
    expect(() => readBatch({ ...request, finishedMg: 1001 })).toThrow(/meat used/)
    expect(() => readBatch({ ...request, confirm: false })).toThrow(/confirm/)
    expect(() => readReceipt({ requestId, receivedOn: '2026-02-31', meat: 'LAMB', supplier: 'Fixture',
      lot: 'A', receivedMg: 1000, purchaseCents: 60 })).toThrow(/received date/)
  })
})

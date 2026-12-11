import { createHash } from 'node:crypto'
import { MAX_COST_CENTS, receiptUseCost, splitBatchCents, summarizeMeasuredYield } from '../../../../../shared/operations/batchEconomics.js'
import { createBatchPlannerStore, receiptFields, weighInFields } from '../repositories/batchPlanner.repository.js'
import { batchError, MEATS, readBatch, readReceipt, readWeighInFinish, readWeighInStart } from '../validators/batchPlanner.validator.js'

const fingerprint = data => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const conflict = () => batchError('Stock changed while you were posting. Refresh and review the quantities.', 409)
const projectReceipt = row => Object.fromEntries(Object.keys(receiptFields).map(key => [key, row[key]]))
const projectWeighIn = row => Object.fromEntries(Object.keys(weighInFields).map(key => [key, row[key]]))

function checkReplay(row, hash, actorId) {
  if (row.requestHash !== hash || row.postedById !== actorId) throw batchError('This posting reference was already used. Refresh before starting another entry.', 409)
}

export function createBatchPlanner(store = createBatchPlannerStore()) {
  async function write(action) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try { return await store.transaction(action) }
      catch (error) {
        if (!['P2034', 'P2002'].includes(error.code)) throw error
        if (attempt === 2) throw conflict()
      }
    }
  }

  return {
    async getWorkspace() {
      const { receipts, batches, variants, recentReceipts, pending, finished, samples } = await store.workspace()
      const yieldByMeat = samples.map(({ meat, posted, trials }) => ({
        meat,
        usable: summarizeMeasuredYield(posted.map(row => ({ rawMg: row.inputMg, finishedMg: row.packedMg + row.retainedMg }))),
        beforePacking: summarizeMeasuredYield(trials),
      }))
      return { receipts: receipts.slice(0, 100), moreReceipts: receipts.length > 100,
        batches, variants: variants.slice(0, 200), moreVariants: variants.length > 200, recentReceipts, yieldByMeat,
        openWeighIns: pending.slice(0, 100), moreWeighIns: pending.length > 100, finishedWeighIns: finished }
    },
    async startWeighIn(body, actorId) {
      const { key, ...data } = readWeighInStart(body)
      return write(async tx => {
        const prior = await tx.priorWeighIn(key)
        if (prior) {
          if (prior.openedById !== actorId || Object.keys(data).some(field => prior[field] !== data[field])) {
            throw batchError('This weigh-in reference was already used.', 409)
          }
          return { replayed: true, weighIn: projectWeighIn(prior) }
        }
        const weighIn = await tx.addWeighIn({ id: key, ...data, openedById: actorId })
        return { replayed: false, weighIn }
      })
    },
    async finishWeighIn(id, body, actorId) {
      const finishedMg = readWeighInFinish(id, body)
      return write(async tx => {
        const prior = await tx.priorWeighIn(id)
        if (!prior) throw batchError('Weigh-in not found.', 404)
        if (prior.measuredAt) {
          if (prior.finishedMg !== finishedMg) throw batchError('A different finish weight is already saved. Refresh the weigh-ins.', 409)
          return { replayed: true, weighIn: projectWeighIn(prior) }
        }
        if (finishedMg > prior.rawMg) throw batchError('The finished net weight cannot exceed the raw weight.')
        const weighIn = await tx.closeWeighIn(id, { finishedMg, closedById: actorId, measuredAt: new Date() })
        return { replayed: false, weighIn }
      })
    },
    async receive(body, actorId) {
      const { key, data } = readReceipt(body)
      const requestHash = fingerprint(data)
      return write(async tx => {
        const prior = await tx.priorReceipt(key)
        if (prior) {
          checkReplay(prior, requestHash, actorId)
          return { replayed: true, receipt: projectReceipt(prior) }
        }
        const receipt = await tx.addReceipt({ id: key, ...data, requestHash, remainingMg: data.receivedMg, postedById: actorId })
        return { replayed: false, receipt }
      })
    },
    async post(body, actorId) {
      const { key, data } = readBatch(body)
      const requestHash = fingerprint(data)
      const { inputs, outputs, ...totals } = data
      return write(async tx => {
        const prior = await tx.priorBatch(key)
        if (prior) {
          checkReplay(prior, requestHash, actorId)
          const { requestHash: _hash, postedById: _actor, ...batch } = prior
          return { replayed: true, batch }
        }
        const receipts = new Map((await tx.receipts(inputs.map(line => line.receiptId))).map(row => [row.id, row]))
        const variants = new Map((await tx.variants(outputs.map(line => line.variantId))).map(row => [row.id, row]))
        const first = receipts.get(inputs[0].receiptId)
        const product = variants.get(outputs[0].variantId)
        if (!first || inputs.some(line => receipts.get(line.receiptId)?.meat !== first.meat)) {
          throw batchError('Use available receipts for one meat type per batch.', 409)
        }
        if (!product || outputs.some(line => variants.get(line.variantId)?.productId !== product.productId)) {
          throw batchError('Choose current stock-tracked SKUs for one product per batch.', 409)
        }
        const protein = product.product.protein?.trim().toUpperCase()
        if (MEATS.includes(protein) && protein !== first.meat) throw batchError('The receipt meat does not match the finished product.')
        if (inputs.some(line => receipts.get(line.receiptId).remainingMg < line.usedMg)) throw conflict()

        const used = inputs.map(line => ({ ...line, costCents: receiptUseCost(receipts.get(line.receiptId), line.usedMg) }))
        const meatCostCents = used.reduce((sum, line) => sum + line.costCents, 0)
        const sharedCost = meatCostCents + totals.laborCents + totals.otherCents
        if (sharedCost + totals.packagingCents > MAX_COST_CENTS) throw batchError('The total batch cost is above the supported limit.')
        const material = splitBatchCents(sharedCost, [...outputs.map(line => line.packedMg), totals.retainedMg])
        const packaging = splitBatchCents(totals.packagingCents, outputs.map(line => line.bags))
        const made = outputs.map((line, index) => {
          const variant = variants.get(line.variantId)
          return { ...line, sku: variant.sku, size: variant.size, catalogPriceCents: variant.price, costCents: material[index] + packaging[index] }
        })
        for (const line of used) {
          if ((await tx.useReceipt(receipts.get(line.receiptId), line.usedMg)).count !== 1) throw conflict()
        }
        // Checkout locks overlapping variants in SKU order; use the same order here.
        for (const line of [...made].sort((a, b) => a.sku.localeCompare(b.sku))) {
          if ((await tx.increaseStock(variants.get(line.variantId), line.bags)).count !== 1) throw conflict()
        }
        const batch = await tx.addBatch({ ...totals, id: key, requestHash, postedById: actorId,
          meat: first.meat, productName: product.product.name, meatCostCents, retainedCostCents: material.at(-1) }, used, made)
        return { replayed: false, batch }
      })
    },
  }
}

export const batchPlanner = createBatchPlanner()

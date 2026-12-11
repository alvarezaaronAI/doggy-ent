import { MAX_COST_CENTS, MAX_WEIGHT_MG } from '../../../../../shared/operations/batchEconomics.js'

export const MEATS = ['CHICKEN', 'BEEF', 'LAMB']
export const batchError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode })
const uuid = value => /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value || '')
const id = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value)
const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max

function requestId(body) {
  if (typeof body?.requestId !== 'string' || !uuid(body.requestId)) throw batchError('A valid posting reference is required.')
  return body.requestId
}

export function readWeighInStart(body) {
  const key = requestId(body)
  const { meat, rawMg } = body
  const reference = typeof body.reference === 'string' ? body.reference.trim() : ''
  if (!MEATS.includes(meat) || !integer(rawMg, 1, MAX_WEIGHT_MG) || reference.length > 80) {
    throw batchError('Choose a meat type and enter a positive raw net weight.')
  }
  return { key, meat, rawMg, reference }
}

export function readWeighInFinish(id, body) {
  if (typeof id !== 'string' || !uuid(id)) throw batchError('Weigh-in not found.', 404)
  if (!integer(body?.finishedMg, 0, MAX_WEIGHT_MG)) throw batchError('Enter the finished net weight, or 0 if there was no output.')
  return body.finishedMg
}

export function readReceipt(body) {
  const key = requestId(body)
  const { meat, receivedOn, receivedMg, purchaseCents } = body
  const supplier = typeof body.supplier === 'string' ? body.supplier.trim() : ''
  const lot = typeof body.lot === 'string' ? body.lot.trim() : ''
  const date = typeof receivedOn === 'string' && /^20\d\d-\d\d-\d\d$/.test(receivedOn) ? new Date(receivedOn) : null
  if (!MEATS.includes(meat) || !supplier || supplier.length > 120 || !lot || lot.length > 80) {
    throw batchError('Choose a meat type and enter a supplier and lot.')
  }
  if (!date || Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== receivedOn) throw batchError('Enter a valid received date.')
  if (!integer(receivedMg, 1, MAX_WEIGHT_MG) || !integer(purchaseCents, 0, MAX_COST_CENTS)) {
    throw batchError('Enter the package’s net weight and purchase cost.')
  }
  return { key, data: { meat, supplier, lot, receivedOn: date, receivedMg, purchaseCents } }
}

function readLines(value, key, parse) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 12) throw batchError('Use 1 to 12 receipt lines and 1 to 12 SKU lines.')
  const lines = value.map(parse)
  if (new Set(lines.map(line => line[key])).size !== lines.length) throw batchError('Use each receipt and SKU only once.')
  return lines.sort((a, b) => a[key].localeCompare(b[key], 'en'))
}

export function readBatch(body) {
  const key = requestId(body)
  const { finishedMg, retainedMg, packagingCents, laborCents, otherCents } = body
  if (!integer(finishedMg, 1, MAX_WEIGHT_MG) || !integer(retainedMg, 0, finishedMg)
    || ![packagingCents, laborCents, otherCents].every(value => integer(value, 0, MAX_COST_CENTS))) {
    throw batchError('Enter valid finished and retained weights and batch costs.')
  }
  const inputs = readLines(body.inputs, 'receiptId', row => {
    if (!row || typeof row.receiptId !== 'string' || !uuid(row.receiptId) || !integer(row.usedMg, 1, MAX_WEIGHT_MG)) {
      throw batchError('Choose a receipt and enter the actual weight used on each line.')
    }
    return { receiptId: row.receiptId, usedMg: row.usedMg }
  })
  const outputs = readLines(body.outputs, 'variantId', row => {
    if (!row || !id(row.variantId) || !integer(row.bags, 1, 10000) || !integer(row.packedMg, row.bags, MAX_WEIGHT_MG)) {
      throw batchError('Choose a SKU, bag count and actual total packed weight on each line.')
    }
    return { variantId: row.variantId, bags: row.bags, packedMg: row.packedMg }
  })
  const inputMg = inputs.reduce((sum, line) => sum + line.usedMg, 0)
  const packedMg = outputs.reduce((sum, line) => sum + line.packedMg, 0)
  if (inputMg > MAX_WEIGHT_MG || packedMg + retainedMg > finishedMg || finishedMg > inputMg) {
    throw batchError('Packed and retained weights must fit the finished weight, and finished weight cannot exceed the meat used.')
  }
  if (body.confirm !== true) throw batchError('Review and confirm the actual quantities before posting.')
  return { key, data: { finishedMg, retainedMg, packagingCents, laborCents, otherCents, inputs, outputs, inputMg, packedMg } }
}

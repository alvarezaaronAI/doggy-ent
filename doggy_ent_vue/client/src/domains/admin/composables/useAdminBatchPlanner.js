import { computed, reactive, ref, watch } from 'vue'
import { calculateBatchPlan, centsFromDollars, receiptUseCost, WEIGHT_UNITS, weightInMg } from '../../../../../shared/operations/batchEconomics.js'
import { loadBatchWorkspace, postBatch, receiveMeat } from '../api/adminBatchPlanner.api.js'

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })
export const dollarsFromCents = cents => dollars.format(cents / 100)
export const ounces = mg => number.format(mg / WEIGHT_UNITS.oz) + ' oz'
export const pounds = mg => number.format(mg / WEIGHT_UNITS.lb) + ' lb'
export const meatLabel = meat => meat[0] + meat.slice(1).toLowerCase()
export const MEAT_OPTIONS = ['CHICKEN', 'BEEF', 'LAMB']

function today() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}
const newReceipt = () => ({ meat: 'CHICKEN', supplier: '', lot: '', receivedOn: today(), weight: '', unit: 'lb', paid: '' })
const batchSettings = () => ({ fill: '', fillUnit: 'oz', target: '', yield: '', finished: '', finishedUnit: 'oz',
  retained: '', packaging: '', labor: '', other: '', confirm: false })
let rowKey = 0
const inputRow = () => ({ key: ++rowKey, receiptId: '', amount: '', unit: 'lb' })
const outputRow = () => ({ key: ++rowKey, variantId: '', bags: '', weight: '', unit: 'oz' })
const canEditAfter = new Set([400, 409, 422])

export function useAdminBatchPlanner() {
  const tab = ref('receipts'), loading = ref(false), saving = ref(false)
  const loadError = ref(''), actionError = ref(''), message = ref('')
  const pending = ref(null)
  const data = ref(null)
  const receipt = reactive(newReceipt())
  const batch = reactive(batchSettings())
  const inputs = ref([inputRow()]), outputs = ref([outputRow()])
  const receipts = computed(() => data.value?.receipts || [])
  const variants = computed(() => data.value?.variants || [])
  const activeMeat = computed(() => receipts.value.find(row => row.id === inputs.value[0].receiptId)?.meat)
  const productId = computed(() => variants.value.find(row => row.id === outputs.value[0].variantId)?.productId)
  const measured = computed(() => {
    const match = data.value?.lastByMeat.find(row => row.meat === activeMeat.value)
    return match ? Math.min(100, Math.round((match.packedMg + match.retainedMg) / match.inputMg * 10000) / 100) : null
  })
  watch(() => [batch.finished, batch.finishedUnit, batch.retained, batch.packaging, batch.labor, batch.other,
    JSON.stringify(inputs.value), JSON.stringify(outputs.value)], () => { batch.confirm = false })

  function receiptOptions(index) {
    const chosen = new Set(inputs.value.filter((_, i) => i !== index).map(row => row.receiptId))
    return receipts.value.filter(row => !chosen.has(row.id) && (index === 0 || !activeMeat.value || row.meat === activeMeat.value))
  }

  function skuOptions(index) {
    const chosen = new Set(outputs.value.filter((_, i) => i !== index).map(row => row.variantId))
    return variants.value.filter(row => !chosen.has(row.id) && (index === 0 || !productId.value || row.productId === productId.value))
  }

  function pickInput(index) {
    if (index === 0) {
      inputs.value.splice(1)
      batch.yield = measured.value ?? ''
    }
  }

  function pickOutput(index) {
    if (index !== 0) return
    outputs.value.splice(1)
    const variant = variants.value.find(row => row.id === outputs.value[0].variantId)
    const knownSize = /^(\d+(?:\.\d+)?)\s*(oz|lb|g)$/i.exec(variant?.size?.trim() || '')
    if (knownSize) [batch.fill, batch.fillUnit] = [knownSize[1], knownSize[2].toLowerCase()]
  }

  const inputSelection = computed(() => inputs.value.map(row => {
    const source = receipts.value.find(item => item.id === row.receiptId)
    return { source, receiptId: row.receiptId, usedMg: weightInMg(row.amount, row.unit) }
  }))
  const inputValid = computed(() => inputSelection.value.every(line => line.usedMg > 0 && line.usedMg <= line.source?.remainingMg))
  const inputMg = computed(() => inputSelection.value.reduce((sum, row) => sum + (row.usedMg || 0), 0))
  const costs = computed(() => Object.fromEntries(['packaging', 'labor', 'other'].map(
    key => [key + 'Cents', centsFromDollars(batch[key] === '' ? '0' : batch[key])],
  )))
  const completeCosts = computed(() => ['packaging', 'labor', 'other'].every(key => batch[key] !== '')
    && !Object.values(costs.value).includes(null))
  const estimate = computed(() => calculateBatchPlan({ inputMg: inputMg.value, yieldPercent: Number(batch.yield),
    fillMg: weightInMg(batch.fill, batch.fillUnit), targetBags: Number(batch.target) }))
  const requiredMg = computed(() => estimate.value?.requiredMg)
  const plan = computed(() => {
    if (!estimate.value || !inputValid.value || Object.values(costs.value).includes(null)) return null
    const prospectiveCostCents = inputSelection.value.reduce((sum, row) => sum + receiptUseCost(row.source, row.usedMg), 0)
      + Object.values(costs.value).reduce((sum, cost) => sum + cost, 0)
    const variant = variants.value.find(row => row.id === outputs.value[0].variantId)
    return { ...estimate.value, prospectiveCostCents, catalogSalesCents: variant ? variant.price * estimate.value.bags : null }
  })

  const actual = computed(() => {
    const finishedMg = weightInMg(batch.finished, batch.finishedUnit)
    const retainedMg = weightInMg(batch.retained === '' ? '0' : batch.retained, batch.finishedUnit)
    const packed = outputs.value.map(row => ({ variantId: row.variantId, bags: Number(row.bags), packedMg: weightInMg(row.weight, row.unit) }))
    const packedMg = packed.reduce((sum, item) => sum + (item.packedMg || 0), 0)
    const ready = inputValid.value && finishedMg > 0 && finishedMg <= inputMg.value && retainedMg !== null
      && packedMg + retainedMg <= finishedMg && completeCosts.value
      && packed.every(row => row.variantId && Number.isSafeInteger(row.bags) && row.bags > 0 && row.packedMg >= row.bags)
    return { ready, finishedMg, retainedMg, packed, packedMg,
      discardedMg: finishedMg !== null && retainedMg !== null ? finishedMg - retainedMg - packedMg : null,
      totalBags: packed.reduce((sum, line) => sum + (line.bags || 0), 0) }
  })

  async function refresh() {
    loading.value = true
    loadError.value = ''
    try {
      const workspace = await loadBatchWorkspace()
      if (!Array.isArray(workspace.receipts) || !Array.isArray(workspace.variants)
        || !Array.isArray(workspace.batches) || !Array.isArray(workspace.recentReceipts) || !Array.isArray(workspace.lastByMeat)) {
        throw new Error('Unable to read the saved batch workspace.')
      }
      data.value = workspace
    } catch (error) { loadError.value = error.message }
    finally { loading.value = false }
  }

  function switchTab(value) {
    actionError.value = ''
    message.value = ''
    tab.value = value
  }

  async function send(operation) {
    if (saving.value) return
    actionError.value = ''
    message.value = ''
    saving.value = true
    pending.value = operation
    try {
      if (operation.kind === 'receipt') {
        const result = await receiveMeat(operation.body)
        Object.assign(receipt, newReceipt())
        message.value = result.replayed ? 'Receipt was already saved. Nothing was added twice.' : 'Meat receipt saved.'
      } else {
        const result = await postBatch(operation.body)
        Object.assign(batch, batchSettings())
        inputs.value = [inputRow()]
        outputs.value = [outputRow()]
        tab.value = 'history'
        message.value = result.replayed ? 'Batch was already posted. Stock was not added twice.' : 'Batch posted. Raw and finished stock updated.'
      }
      pending.value = null
      await refresh()
    } catch (error) {
      actionError.value = canEditAfter.has(error.status)
        ? error.message : 'Posting could not be confirmed. Retry this same submission to avoid a duplicate.'
      if (canEditAfter.has(error.status)) pending.value = null
    } finally { saving.value = false }
  }

  function submitReceipt() {
    if (pending.value) return
    const { weight, unit, paid, ...fields } = receipt
    const receivedMg = weightInMg(weight, unit), purchaseCents = centsFromDollars(paid)
    if (!(receivedMg > 0) || purchaseCents === null) {
      actionError.value = 'Enter a positive net weight and a valid purchase cost.'
      return
    }
    return send({ kind: 'receipt', body: { ...fields, receivedMg, purchaseCents, requestId: crypto.randomUUID() } })
  }

  function submitBatch() {
    if (pending.value || !actual.value.ready || !batch.confirm) return
    const { finishedMg, retainedMg, packed } = actual.value
    return send({ kind: 'batch', body: { requestId: crypto.randomUUID(), confirm: true, finishedMg, retainedMg,
      ...costs.value, inputs: inputSelection.value.map(({ receiptId, usedMg }) => ({ receiptId, usedMg })), outputs: packed } })
  }

  return {
    tab, loading, saving, loadError, actionError, message, pending, data, receipt, batch, inputs, outputs,
    receipts, variants, measured, inputValid, inputMg, plan, requiredMg, completeCosts, actual, receiptOptions, skuOptions, pickInput, pickOutput,
    addInput: () => inputs.value.push(inputRow()), addOutput: () => outputs.value.push(outputRow()),
    refresh, switchTab, submitReceipt, submitBatch, retry: () => pending.value && send(pending.value),
  }
}

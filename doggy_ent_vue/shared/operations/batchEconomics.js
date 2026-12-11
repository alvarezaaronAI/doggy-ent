export const WEIGHT_UNITS = { lb: 453592.37, oz: 28349.523125, g: 1000 }
export const MAX_WEIGHT_MG = 100_000_000
export const MAX_COST_CENTS = 10_000_000

export function weightInMg(value, unit) {
  if (!Object.hasOwn(WEIGHT_UNITS, unit) || !/^\d+(?:\.\d{1,4})?$/.test(String(value).trim())) return null
  const mg = Math.round(Number(value) * WEIGHT_UNITS[unit])
  return Number.isSafeInteger(mg) && mg >= 0 && mg <= MAX_WEIGHT_MG ? mg : null
}

export function centsFromDollars(value) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(value).trim())) return null
  const cents = Math.round(Number(value) * 100)
  return Number.isSafeInteger(cents) && cents >= 0 && cents <= MAX_COST_CENTS ? cents : null
}

export function receiptUseCost(receipt, usedMg) {
  const alreadyUsed = receipt.receivedMg - receipt.remainingMg
  const spentAt = mg => Math.round(receipt.purchaseCents * mg / receipt.receivedMg)
  return spentAt(alreadyUsed + usedMg) - spentAt(alreadyUsed)
}

export function calculateBatchPlan({ inputMg, yieldPercent, fillMg, targetBags }) {
  if (!(inputMg >= 0 && fillMg > 0 && yieldPercent > 0 && yieldPercent <= 100)) return null
  const finishedMg = Math.floor(inputMg * yieldPercent / 100)
  const bags = Math.floor(finishedMg / fillMg)
  return {
    finishedMg, bags, leftoverMg: finishedMg - bags * fillMg,
    requiredMg: Number.isSafeInteger(targetBags) && targetBags > 0
      ? Math.ceil(targetBags * fillMg * 100 / yieldPercent) : null,
  }
}

// Round each share down, then give leftover cents to the largest remainders.
export function splitBatchCents(totalCents, weights) {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  if (!total) return weights.map(() => 0)
  const shares = weights.map((weight, index) => {
    const numerator = totalCents * weight
    return { index, cents: Math.floor(numerator / total), remainder: numerator % total }
  })
  const leftover = totalCents - shares.reduce((sum, share) => sum + share.cents, 0)
  const order = [...shares].sort((a, b) => b.remainder - a.remainder || a.index - b.index)
  for (let i = 0; i < leftover; i++) order[i].cents++
  return shares.map(share => share.cents)
}

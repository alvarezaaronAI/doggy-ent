import { prisma } from '../../../db/prisma.js'
import { MEATS } from '../validators/batchPlanner.validator.js'

export const stockedProduct = {
  status: { not: 'ARCHIVED' },
  isTestProduct: false,
  OR: [{ sellingMode: 'INVENTORY_LIMITED' }, { sellingMode: null }],
}
export const stockedVariant = { isActive: true, product: stockedProduct }
export const receiptFields = {
  id: true, meat: true, supplier: true, lot: true, receivedOn: true, receivedMg: true, remainingMg: true, purchaseCents: true,
}
export const batchFields = {
  id: true, meat: true, productName: true, createdAt: true, finishedMg: true, retainedMg: true,
  retainedCostCents: true, packedMg: true, inputMg: true, meatCostCents: true,
  packagingCents: true, laborCents: true, otherCents: true,
  inputs: { select: { usedMg: true, costCents: true, receipt: { select: { supplier: true, lot: true } } } },
  outputs: {
    orderBy: { sku: 'asc' },
    select: { variantId: true, sku: true, size: true, bags: true, packedMg: true, costCents: true, catalogPriceCents: true },
  },
}
const variantFields = {
  id: true, sku: true, size: true, price: true, inventory: true, productId: true,
  product: { select: { name: true, protein: true } },
}

export function createBatchPlannerStore(db = prisma) {
  return {
    workspace: () => db.$transaction([
      db.rawMeatReceipt.findMany({ where: { remainingMg: { gt: 0 } }, orderBy: [{ receivedOn: 'asc' }, { id: 'asc' }], take: 101, select: receiptFields }),
      db.productionBatch.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 25, select: batchFields }),
      db.productVariant.findMany({ where: stockedVariant, orderBy: { sku: 'asc' }, take: 201, select: variantFields }),
      db.rawMeatReceipt.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 25, select: receiptFields }),
      ...MEATS.map(meat => db.productionBatch.findFirst({ where: { meat }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        select: { meat: true, inputMg: true, packedMg: true, retainedMg: true } })),
    ], { isolationLevel: 'RepeatableRead' }),
    transaction: work => db.$transaction(tx => work({
      priorReceipt: id => tx.rawMeatReceipt.findUnique({ where: { id } }),
      addReceipt: data => tx.rawMeatReceipt.create({ data, select: receiptFields }),
      priorBatch: id => tx.productionBatch.findUnique({ where: { id }, select: { ...batchFields, requestHash: true, postedById: true } }),
      receipts: ids => tx.rawMeatReceipt.findMany({ where: { id: { in: ids } }, select: receiptFields }),
      variants: ids => tx.productVariant.findMany({ where: { ...stockedVariant, id: { in: ids } }, select: variantFields }),
      useReceipt: (receipt, usedMg) => tx.rawMeatReceipt.updateMany({
        where: { id: receipt.id, remainingMg: receipt.remainingMg },
        data: { remainingMg: { decrement: usedMg } },
      }),
      increaseStock: (variant, bags) => tx.productVariant.updateMany({
        where: { ...stockedVariant, id: variant.id, sku: variant.sku, inventory: { lte: 2147483647 - bags } },
        data: { inventory: { increment: bags } },
      }),
      addBatch: (data, inputs, outputs) => tx.productionBatch.create({
        data: { ...data, inputs: { createMany: { data: inputs } }, outputs: { createMany: { data: outputs } } },
        select: batchFields,
      }),
    }), { isolationLevel: 'Serializable' }),
  }
}

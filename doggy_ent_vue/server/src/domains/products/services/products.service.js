import { prisma } from '../../../db/prisma.js'
import { assertMediaImagesExist } from '../../media/services/mediaReferences.service.js'
import {
  buildProductMutationData,
  mapProductWithDisplayPrice,
  normalizeProductInput,
} from '../mappers/products.mapper.js'
import {
  normalizeInventoryQuantity,
} from '../utils/products.utils.js'

export async function fetchAllProducts({ includeUnpublished = false } = {}) {
  const products = await prisma.product.findMany({
    where: includeUnpublished ? {} : { status: { in: ['ACTIVE', 'OUT_OF_STOCK', 'COMING_SOON'] } },
    include: {
      variants: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  return products.map(mapProductWithDisplayPrice)
}

export async function fetchProductBySlug(slug) {
  const product = await prisma.product.findUnique({
    where: {
      slug,
    },
    include: {
      variants: true,
    },
  })

  if (!product || ['DRAFT', 'ARCHIVED'].includes(product.status)) {
    return null
  }

  return mapProductWithDisplayPrice(product)
}

export async function createProduct(productInput) {
  const normalizedProduct = normalizeProductInput(productInput)
  await assertMediaImagesExist([normalizedProduct.image])

  const createdProduct = await prisma.product.create({
    data: buildProductMutationData(normalizedProduct),
    include: {
      variants: true,
    },
  })

  return mapProductWithDisplayPrice(createdProduct)
}

export async function updateProductById(productId, productInput) {
  await assertMediaImagesExist([productInput.image])
  const conflict = message => Object.assign(new Error(message), { statusCode: 409 })
  try {
    const updated = await prisma.$transaction(async tx => {
      const existing = await tx.product.findUnique({ where: { id: productId }, include: { variants: true } })
      if (!existing) return null
      const bySize = new Map(existing.variants.map(variant => [variant.size, variant]))
      const submitted = new Map(productInput.variants.map(variant => [variant.size, variant]))
      const normalized = normalizeProductInput({ ...productInput, variants: productInput.variants.map(variant => ({
        ...variant, isActive: variant.isActive ?? bySize.get(variant.size)?.isActive,
      })) })
      const data = buildProductMutationData(normalized)
      const linked = await tx.productVariant.findMany({
        where: { productId, batchOutputs: { some: {} } }, select: { id: true, size: true, sku: true, inventory: true },
      })
      if (!linked.length) {
        await tx.productVariant.deleteMany({ where: { productId } })
      } else {
        const nextBySize = new Map(data.variants.create.map(variant => [variant.size, variant]))
        for (const variant of linked) {
          const next = nextBySize.get(variant.size)
          if (!next || next.sku !== variant.sku) throw conflict('A SKU with batch history cannot be removed or renamed in Products.')
          if (next.inventory !== variant.inventory && submitted.get(variant.size)?.expectedQuantity !== variant.inventory) {
            throw conflict('Stock changed since you opened this product. Reload before changing inventory.')
          }
        }
        // Keep production-linked variants anchored to their original history.
        data.variants = {
          update: data.variants.create.filter(row => bySize.has(row.size))
            .map(row => ({ where: { id: bySize.get(row.size).id }, data: row })),
          create: data.variants.create.filter(row => !bySize.has(row.size)),
          deleteMany: { id: { in: existing.variants.filter(row => !nextBySize.has(row.size)).map(row => row.id) } },
        }
      }
      return tx.product.update({ where: { id: productId }, data, include: { variants: true } })
    }, { isolationLevel: 'Serializable' })
    return updated ? mapProductWithDisplayPrice(updated) : null
  } catch (error) {
    if (error.code === 'P2034') throw conflict('Stock changed while you were saving. Reload the product and try again.')
    throw error
  }
}

export async function decrementProductInventory({
  items = [],
}) {
  for (const item of items) {
    const quantityToRemove = normalizeInventoryQuantity(
      item.quantity,
    )

    if (!quantityToRemove) {
      continue
    }

    const sku = item.variant?.sku || item.sku

    if (!sku) {
      continue
    }

    const variant = await prisma.productVariant.findUnique({
      where: {
        sku,
      },
    })

    if (!variant) {
      throw new Error(
        `Variant not found for SKU: ${sku}`,
      )
    }

    if (variant.inventory < quantityToRemove) {
      throw new Error(
        `Insufficient inventory for SKU: ${sku}`,
      )
    }

    await prisma.productVariant.update({
      where: {
        sku,
      },

      data: {
        inventory: {
          decrement: quantityToRemove,
        },
      },
    })
  }
}

export async function deleteProductById(productId) {
  const existingProduct = await prisma.product.findUnique({
    where: {
      id: productId,
    },
  })

  if (!existingProduct) {
    return null
  }

  await prisma.product.delete({
    where: {
      id: productId,
    },
  })

  return existingProduct
}

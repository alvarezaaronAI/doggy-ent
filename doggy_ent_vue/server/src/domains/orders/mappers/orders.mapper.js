import { mapPublicTaxDetails } from '../../../shared/utils/taxSnapshot.js'
import { isStripePaymentIntentId, mapStripeOrderFinancial, stripeOrderSyncEnabled } from '../../payments/utils/stripeOrderFinancial.js'

export function mapOrderItem(orderItem) {
  return {
    id: orderItem.id,
    productId: orderItem.productId,
    productName: orderItem.productName,
    productImage: orderItem.productImage,
    size: orderItem.size,
    sku: orderItem.sku,
    quantity: Number(orderItem.quantity || 0),
    unitPrice: Number(orderItem.unitPrice || 0),
    lineTotal: Number(orderItem.lineTotal || 0),
  }
}

export function mapOrderCampaignUsage(usage) {
  if (!usage) {
    return null
  }

  return {
    id: usage.id,
    orderId: usage.orderId,
    campaignId: usage.campaignId,
    campaignName: usage.campaign?.name || null,
    slug: usage.campaign?.slug || null,
    pageAvailable: usage.campaign?.publicPageEnabled === true && !['DRAFT', 'ARCHIVED'].includes(usage.campaign?.status),
    donationType: usage.campaign?.donationType,
    donationValue: usage.campaign?.donationValue,
    donationTarget: usage.campaign?.donationTarget || null,
    donationAmount: Number(usage.donationAmount || 0),
    eligibleSubtotal: Number(usage.eligibleSubtotal || 0),
    matchedProductIds: Array.isArray(usage.matchedProductIds)
      ? usage.matchedProductIds
      : [],
    createdAt: usage.createdAt,
    updatedAt: usage.updatedAt,
  }
}

export function mapOrderPromoUsage(usage) {
  if (!usage) {
    return null
  }

  return {
    id: usage.id,
    promoId: usage.promoId,
    promoCode: usage.promo?.code || null,
    promoName: usage.promo?.name || null,
    customerEmail: usage.customerEmail,
    discountAmount: Number(usage.discountAmount || 0),
    subtotalAmount: Number(usage.subtotalAmount || 0),
    redeemedAt: usage.redeemedAt,
  }
}

export function mapOrderStatusHistoryEntry(entry) {
  if (!entry) {
    return null
  }

  return {
    id: entry.id,
    orderId: entry.orderId,
    fromStatus: entry.fromStatus,
    toStatus: entry.toStatus,
    note: entry.note,
    changedByType: entry.changedByType,
    changedBy: entry.changedBy,
    createdAt: entry.createdAt,
  }
}

export function mapOrderShipmentEvent(event) {
  if (!event) {
    return null
  }

  return {
    id: event.id,
    status: event.status,
    message: event.message,
    location: event.location,
    occurredAt: event.occurredAt,
    createdAt: event.createdAt,
  }
}

export function mapOrderShipment(shipment) {
  if (!shipment) {
    return null
  }

  return {
    id: shipment.id,
    carrier: shipment.carrier,
    trackingNumber: shipment.trackingNumber,
    trackingUrl: shipment.trackingUrl,
    shipmentStatus: shipment.shipmentStatus,
    estimatedDelivery: shipment.estimatedDelivery,
    shippedAt: shipment.shippedAt,
    deliveredAt: shipment.deliveredAt,
    lastSyncedAt: shipment.lastSyncedAt,
    source: shipment.source,
    createdAt: shipment.createdAt,
    updatedAt: shipment.updatedAt,
    events: Array.isArray(shipment.events)
      ? shipment.events
          .map(mapOrderShipmentEvent)
          .filter(Boolean)
      : [],
  }
}

export function mapOrderEmailDelivery(delivery) {
  if (!delivery) {
    return null
  }

  return {
    id: delivery.id,
    event: delivery.event,
    recipient: delivery.recipient,
    subject: delivery.subject,
    provider: delivery.provider,
    status: delivery.status,
    automatic: delivery.automatic === true,
    errorMessage: delivery.errorMessage,
    sentAt: delivery.sentAt,
    createdAt: delivery.createdAt,
  }
}

export function mapCustomerShipment(shipment) {
  const mappedShipment = mapOrderShipment(shipment)

  if (!mappedShipment) {
    return null
  }

  return {
    carrier: mappedShipment.carrier,
    trackingNumber: mappedShipment.trackingNumber,
    trackingUrl: mappedShipment.trackingUrl,
    shipmentStatus: mappedShipment.shipmentStatus,
    estimatedDelivery: mappedShipment.estimatedDelivery,
    shippedAt: mappedShipment.shippedAt,
    deliveredAt: mappedShipment.deliveredAt,
    lastSyncedAt: mappedShipment.lastSyncedAt,
    events: mappedShipment.events.map((event) => ({
      status: event.status,
      message: event.message,
      location: event.location,
      occurredAt: event.occurredAt,
    })),
  }
}

export function getOrderDonationAmount(order) {
  const campaigns = frozenAttribution(order)?.campaigns || order?.campaignUsages
  return Array.isArray(campaigns)
    ? campaigns.reduce(
        (total, usage) => total + Number(usage.donationAmount || 0),
        0,
      )
    : 0
}

function frozenAttribution(order) {
  const snapshot = order?.attributionSnapshot
  return snapshot?.version === 1 && Array.isArray(snapshot.campaigns) ? snapshot : null
}

function mapFrozenCampaigns(order, snapshot) {
  return snapshot.campaigns.map(frozen => {
    const usage = order.campaignUsages?.find(entry => entry.campaignId === frozen.campaignId)
    return mapOrderCampaignUsage({
      id: usage?.id, orderId: order.id, campaignId: frozen.campaignId,
      donationAmount: frozen.donationAmount, eligibleSubtotal: frozen.eligibleSubtotal,
      matchedProductIds: frozen.matchedProductIds,
      createdAt: usage?.createdAt || order.createdAt, updatedAt: usage?.updatedAt || order.createdAt,
      campaign: {
        ...usage?.campaign,
        name: frozen.campaignName, donationTarget: frozen.donationTarget,
        donationType: frozen.donationType, donationValue: frozen.donationValue,
      },
    })
  })
}

function mapFrozenPromo(order, frozen) {
  if (!frozen) return null
  return mapOrderPromoUsage({
    id: order.promoUsage?.id, promoId: frozen.promoId, customerEmail: frozen.customerEmail,
    discountAmount: frozen.discountAmount, subtotalAmount: frozen.subtotalAmount,
    redeemedAt: order.promoUsage?.redeemedAt || order.createdAt,
    promo: { code: frozen.promoCode, name: frozen.promoName },
  })
}

export function getCustomerOrderReference(order) {
  if (!order) {
    return null
  }

  if (order.orderNumber) {
    return order.orderNumber
  }

  return String(order.id || '').slice(-8).toUpperCase()
}

export function mapOrder(order) {
  if (!order) {
    return null
  }

  const snapshot = frozenAttribution(order)
  const { stripeFinancialSnapshot, stripeFinancialRevision, ...publicOrderFields } = order
  return {
    ...publicOrderFields,
    ...(isStripePaymentIntentId(order.stripePaymentIntentId) ? {
      stripeFinancial: mapStripeOrderFinancial(order) || order.stripeFinancial || null,
      stripeSyncAvailable: stripeOrderSyncEnabled(),
    } : {}),
    total: Number(order.total || 0),
    subtotal: Number(order.subtotal || 0),
    shippingAmount: Number(order.shippingAmount || 0),
    shippingCarrier: order.shippingCarrier || null,
    shippingService: order.shippingService || null,
    shippingRateId: order.shippingRateId || null,
    shippingRateProvider: order.shippingRateProvider || null,
    discountAmount: Number(order.discountAmount || 0),
    taxAmount: Number(order.taxAmount || 0),
    taxDetails: mapPublicTaxDetails(order.taxSnapshot || order.taxDetails, Number(order.taxAmount || 0)),
    donationAmount: getOrderDonationAmount(order),
    customerReference: getCustomerOrderReference(order),
    promoUsage: snapshot ? mapFrozenPromo(order, snapshot.promo) : mapOrderPromoUsage(order.promoUsage),
    statusHistory: Array.isArray(order.statusHistory)
      ? order.statusHistory
          .map(mapOrderStatusHistoryEntry)
          .filter(Boolean)
      : [],
    lastStatusChange: Array.isArray(order.statusHistory)
      ? mapOrderStatusHistoryEntry(order.statusHistory[0])
      : null,
    shipments: Array.isArray(order.shipments)
      ? order.shipments
          .map(mapOrderShipment)
          .filter(Boolean)
      : [],
    shipment: Array.isArray(order.shipments)
      ? mapOrderShipment(order.shipments[0])
      : null,
    campaignAttributions: snapshot ? mapFrozenCampaigns(order, snapshot) : Array.isArray(order.campaignUsages)
      ? order.campaignUsages
          .map(mapOrderCampaignUsage)
          .filter(Boolean)
      : [],
    emailDeliveries: Array.isArray(order.emailDeliveries)
      ? order.emailDeliveries
          .map(mapOrderEmailDelivery)
          .filter(Boolean)
      : [],
    items: Array.isArray(order.items)
      ? order.items.map(mapOrderItem)
      : [],
  }
}

export function mapCustomerOrder(order) {
  const mappedOrder = mapOrder(order)

  if (!mappedOrder) {
    return null
  }

  return {
    orderNumber: mappedOrder.orderNumber,
    customerReference: mappedOrder.customerReference,
    customerName: mappedOrder.customerName,
    customerEmail: mappedOrder.customerEmail,
    customerPhone: mappedOrder.customerPhone,
    deliveryNotes: mappedOrder.deliveryNotes,
    address1: mappedOrder.address1,
    address2: mappedOrder.address2,
    city: mappedOrder.city,
    state: mappedOrder.state,
    zip: mappedOrder.zip,
    country: mappedOrder.country,
    status: mappedOrder.status,
    paymentStatus: mappedOrder.stripeFinancial
      ? mappedOrder.stripeFinancial.status === 'REFUNDED' ? 'REFUNDED' : mappedOrder.stripeFinancial.amountCapturedCents > 0 ? 'PAID' : 'PENDING'
      : mappedOrder.status === 'REFUNDED' ? 'REFUNDED' : order.stripePaymentIntentId ? 'PAID' : 'PENDING',
    receiptEmailStatus: getReceiptEmailStatus(order.emailDeliveries),
    total: mappedOrder.total,
    subtotal: mappedOrder.subtotal,
    shippingMethod: mappedOrder.shippingMethod,
    shippingCarrier: mappedOrder.shippingCarrier,
    shippingService: mappedOrder.shippingService,
    shippingRateId: mappedOrder.shippingRateId,
    shippingRateProvider: mappedOrder.shippingRateProvider,
    shippingAmount: mappedOrder.shippingAmount,
    discountAmount: mappedOrder.discountAmount,
    taxAmount: mappedOrder.taxAmount,
    taxDetails: mappedOrder.taxDetails,
    donationAmount: mappedOrder.donationAmount,
    currency: mappedOrder.currency,
    createdAt: mappedOrder.createdAt,
    updatedAt: mappedOrder.updatedAt,
    items: mappedOrder.items,
    promoUsage: mappedOrder.promoUsage,
    shipment: mapCustomerShipment(mappedOrder.shipment),
    shipments: Array.isArray(mappedOrder.shipments)
      ? mappedOrder.shipments
          .map(mapCustomerShipment)
          .filter(Boolean)
      : [],
    campaignAttributions: mappedOrder.campaignAttributions,
  }
}

export function getReceiptEmailStatus(deliveries = []) {
  const statuses = deliveries.filter(delivery => delivery.event === 'ORDER_CONFIRMATION').map(delivery => delivery.status)
  return ['SENT', 'QUEUED', 'PENDING', 'FAILED', 'MOCKED'].find(status => statuses.includes(status)) || 'NOT_SENT'
}

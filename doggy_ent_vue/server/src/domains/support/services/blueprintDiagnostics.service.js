import { recordInternalIssue } from './support.service.js'
import { logOperationalFailure } from '../../../shared/utils/operationalLog.js'

const signals = Object.freeze({
  quote: ['POST /api/checkout/preview', 'Checkout could not provide a trusted total.', 'No payment was started by this request.'],
  'prepare-payment': ['POST /api/checkout/create-payment-intent', 'Checkout could not prepare secure payment.', 'Inspect the existing checkout attempt before advising another payment.'],
  'finalize-order': ['Verified checkout recovery', 'Verified payment could not finish saving the order.', 'Check payment and order status before advising another payment.'],
})

export function blueprintDiagnosticsEnabled(env = process.env) {
  if (env.NODE_ENV !== 'development' || env.ADMIN_DATA_TARGET !== 'LOCAL'
    || env.SYSTEM_BLUEPRINT_DIAGNOSTICS !== 'true') return false
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(env.DATABASE_URL).hostname)
  } catch {
    return false
  }
}

export function createBlueprintReporter({
  record = recordInternalIssue, enabled = blueprintDiagnosticsEnabled,
  now = Date.now, onError = logOperationalFailure,
} = {}) {
  const counts = new Map()
  return async (key, httpStatus, verifiedCustomerId = null) => {
    const verifiedOrderBlocked = key === 'finalize-order' && httpStatus === 409
    if (!enabled() || !Object.hasOwn(signals, key) || !Number.isInteger(httpStatus)
      || (httpStatus < 500 && !verifiedOrderBlocked) || httpStatus > 599) return

    const minute = Math.floor(now() / 60000)
    const recent = counts.get(key)
    if (recent?.minute === minute && recent.count >= 15) return
    counts.set(key, { minute, count: recent?.minute === minute ? recent.count + 1 : 1 })
    const [route, summary, safeDetails] = signals[key]
    const customerId = typeof verifiedCustomerId === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(verifiedCustomerId)
      ? verifiedCustomerId : null
    try {
      await record({
        category: 'SYSTEM_BLUEPRINT',
        source: 'blueprint:' + key,
        route,
        summary,
        safeDetails,
        occurrenceContext: { httpStatus, ...(customerId ? { customerId } : {}) },
      })
    } catch (error) {
      onError('BLUEPRINT_DIAGNOSTIC_WRITE_FAILED', error)
    }
  }
}

export const reportBlueprintFailure = createBlueprintReporter()

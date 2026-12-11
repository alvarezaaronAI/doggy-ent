import { effectScope } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { loadBatchWorkspace, startWeighIn } from '../../../src/domains/admin/api/adminBatchPlanner.api.js'
import { useAdminBatchPlanner } from '../../../src/domains/admin/composables/useAdminBatchPlanner.js'

vi.mock('../../../src/domains/admin/api/adminBatchPlanner.api.js', () => ({
  finishWeighIn: vi.fn(),
  loadBatchWorkspace: vi.fn(),
  postBatch: vi.fn(),
  receiveMeat: vi.fn(),
  startWeighIn: vi.fn(),
}))

afterEach(() => vi.unstubAllGlobals())

it('retries an unconfirmed raw weigh-in with the same request after a same-tab reload', async () => {
  const storage = new Map()
  vi.stubGlobal('sessionStorage', {
    getItem: key => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  })
  const requestId = '9ae277c0-ea2c-47ce-8caf-1605429c7e54'
  vi.stubGlobal('crypto', { randomUUID: vi.fn(() => requestId) })
  vi.mocked(startWeighIn)
    .mockRejectedValueOnce(new Error('Response lost'))
    .mockResolvedValueOnce({ replayed: true })
  vi.mocked(loadBatchWorkspace).mockResolvedValue({
    receipts: [], variants: [], batches: [], recentReceipts: [], yieldByMeat: [], openWeighIns: [], finishedWeighIns: [],
  })

  const initialScope = effectScope()
  const initial = initialScope.run(useAdminBatchPlanner)
  try {
    Object.assign(initial.weighIn, { meat: 'BEEF', reference: 'LOT-001', weight: '100', unit: 'g' })
    await initial.submitWeighIn()
    expect(initial.pending.value.body).toEqual({ meat: 'BEEF', reference: 'LOT-001', rawMg: 100000, requestId })
  } finally {
    initialScope.stop()
  }

  const reloadedScope = effectScope()
  const reloaded = reloadedScope.run(useAdminBatchPlanner)
  try {
    expect(reloaded.tab.value).toBe('weigh-ins')
    await reloaded.submitWeighIn()
    expect(startWeighIn).toHaveBeenCalledTimes(1)
    await reloaded.retry()
    expect(startWeighIn).toHaveBeenCalledTimes(2)
    expect(startWeighIn.mock.calls[1]).toEqual(startWeighIn.mock.calls[0])
    expect(reloaded.pending.value).toBeNull()
    expect(storage.size).toBe(0)
  } finally {
    reloadedScope.stop()
  }
})

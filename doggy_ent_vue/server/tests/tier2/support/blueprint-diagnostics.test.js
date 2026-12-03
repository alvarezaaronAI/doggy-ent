import { describe, expect, it, vi } from 'vitest'
import { blueprintDiagnosticsEnabled, createBlueprintReporter } from '../../../src/domains/support/services/blueprintDiagnostics.service.js'

describe('private development blueprint reporter', () => {
  const env = {
    NODE_ENV: 'development', ADMIN_DATA_TARGET: 'LOCAL', SYSTEM_BLUEPRINT_DIAGNOSTICS: 'true',
    DATABASE_URL: 'postgresql://local@127.0.0.1/fixture',
  }

  it('requires explicit local development, not hosted, Railway, remote DB or an implicit default', () => {
    expect(blueprintDiagnosticsEnabled(env)).toBe(true)
    for (const override of [
      { NODE_ENV: 'production' }, { ADMIN_DATA_TARGET: 'RAILWAY_DB' },
      { SYSTEM_BLUEPRINT_DIAGNOSTICS: undefined }, { DATABASE_URL: 'postgresql://fixture@shared.invalid/db' },
    ]) expect(blueprintDiagnosticsEnabled({ ...env, ...override })).toBe(false)
  })

  it('records allowlisted operations and verified customer references without raw error data', async () => {
    const record = vi.fn()
    const report = createBlueprintReporter({ record, enabled: () => true })
    await report('quote', 503)
    await report('prepare-payment', 500, 'fictional-user')
    await report('finalize-order', 409, 'unsafe@fixture.invalid')
    expect(record.mock.calls.map(([issue]) => [issue.source, issue.occurrenceContext])).toEqual([
      ['blueprint:quote', { httpStatus: 503 }],
      ['blueprint:prepare-payment', { httpStatus: 500, customerId: 'fictional-user' }],
      ['blueprint:finalize-order', { httpStatus: 409 }],
    ])
    expect(JSON.stringify(record.mock.calls)).not.toContain('unsafe@fixture.invalid')
  })

  it('ignores routine invalid input and bounds write volume per operation', async () => {
    let now = 60000
    const record = vi.fn()
    const report = createBlueprintReporter({ record, enabled: () => true, now: () => now })
    await report('quote', 409)
    await report('prepare-payment', 429)
    await report('arbitrary-source', 500)
    expect(record).not.toHaveBeenCalled()
    for (let i = 0; i < 20; i++) await report('quote', 500)
    expect(record).toHaveBeenCalledTimes(15)
    now += 60000
    await report('quote', 500)
    expect(record).toHaveBeenCalledTimes(16)
  })

  it('keeps a failed diagnostic write from disrupting the originating checkout', async () => {
    const onError = vi.fn()
    const report = createBlueprintReporter({
      record: async () => { throw new Error('fixture write unavailable') },
      enabled: () => true, onError,
    })
    await expect(report('quote', 500)).resolves.toBeUndefined()
    expect(onError).toHaveBeenCalledWith('BLUEPRINT_DIAGNOSTIC_WRITE_FAILED', expect.any(Error))
  })
})

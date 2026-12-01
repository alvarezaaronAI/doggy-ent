import { describe, expect, it } from 'vitest'
import { resendBudgetDecision } from '../../../src/domains/emails/repositories/resendBudget.repository.js'

describe('Resend account security budget', () => {
  const limits = { day: 0n, month: 0n, recentRecipient: false, units: 1 }
  const decide = (event, overrides) => resendBudgetDecision({ ...limits, ...overrides, event })

  it('holds verification before it uses reset headroom', () => {
    expect(decide('ACCOUNT_VERIFICATION', { day: 69n, month: 2389n })).toBeNull()
    expect(decide('ACCOUNT_VERIFICATION', { day: 70n })).toBe('RESEND_BUDGET_REACHED')
    expect(decide('ACCOUNT_VERIFICATION', { month: 2390n })).toBe('RESEND_BUDGET_REACHED')
  })

  it('permits resets in the reserve but stops at either cap', () => {
    expect(decide('PASSWORD_RESET', { day: 79n, month: 2399n })).toBeNull()
    expect(decide('PASSWORD_RESET', { day: 80n })).toBe('RESEND_BUDGET_REACHED')
    expect(decide('PASSWORD_RESET', { month: 2400n })).toBe('RESEND_BUDGET_REACHED')
  })

  it('holds a repeated message to the same inbox within that event cooldown', () => {
    expect(decide('ACCOUNT_VERIFICATION', { recentRecipient: true })).toBe('VERIFICATION_COOLDOWN')
    expect(decide('PASSWORD_RESET', { recentRecipient: true })).toBe('PASSWORD_RESET_COOLDOWN')
  })
})

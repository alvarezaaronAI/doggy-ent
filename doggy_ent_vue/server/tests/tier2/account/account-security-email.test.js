import { afterEach, describe, expect, it, vi } from 'vitest'
import { EMAIL_EVENTS } from '../../../src/domains/emails/constants/emailEvents.constants.js'
import { renderEmailTemplate } from '../../../src/domains/emails/mappers/emailTemplates.mapper.js'

afterEach(() => vi.unstubAllEnvs())

describe('branded account security email templates', () => {
  it.each([
    [EMAIL_EVENTS.ACCOUNT_VERIFICATION, 'Verify my email'],
    [EMAIL_EVENTS.EMAIL_VERIFICATION, 'Verify my email'],
    [EMAIL_EVENTS.PASSWORD_RESET, 'Reset password'],
  ])('uses the branded layout and event-specific action for %s', (event, action) => {
    vi.stubEnv('FRONTEND_URL', 'https://shop.example.test')
    const actionUrl = 'https://shop.example.test/account/fixture-action'
    const email = renderEmailTemplate({ event, actionUrl, customerName: 'Fixture <customer>' })
    expect(email.html).toContain('/email-assets/monogram.png')
    expect(email.html).toContain('/email-assets/paw.png')
    expect(email.html).toContain('Fixture &lt;customer&gt;')
    expect(email.html).toContain(`>${action}</a>`)
    expect(email.text).toContain(`${action}: ${actionUrl}`)
  })
})

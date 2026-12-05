import { describe, expect, it } from 'vitest'
import { manualReceiptHref } from '../../../src/domains/admin/utils/manualReceiptDraft.js'

const starter = 'suggested-received'
const preview = {
  templateId: starter, sample: false, previewProof: 'fixture-proof',
  recipient: 'buyer+test@example.test', subject: 'Receipt & thanks #1', text: 'Private receipt contents.',
}

describe('external receipt draft', () => {
  it('encodes exactly one recipient and subject, without a body or preview proof', () => {
    expect(manualReceiptHref(preview, starter))
      .toBe('mailto:buyer%2Btest@example.test?subject=Receipt%20%26%20thanks%20%231')
  })

  it.each([
    [null, starter],
    [{ ...preview, sample: true }, starter],
    [{ ...preview, previewProof: null }, starter],
    [{ ...preview, templateId: 'old-receipt' }, starter],
    [{ ...preview, templateId: 'editable-receipt' }, 'editable-receipt'],
    [{ ...preview, templateId: 'suggested-shipped' }, 'suggested-shipped'],
    [preview, undefined],
    [{ ...preview, text: '' }, starter],
  ])('offers no external draft without an eligible actual receipt', (data, selected) => {
    expect(manualReceiptHref(data, selected)).toBe('')
  })

  it.each(['buyer@example.test,bcc@example.test', 'buyer@example.test?bcc=other@example.test',
    'buyer@example.test\n', 'mailto:buyer@example.test'])
    ('rejects non-single or malformed recipient %j', recipient => {
      expect(manualReceiptHref({ ...preview, recipient }, starter)).toBe('')
    })

  it('escapes special characters in one valid mailbox', () => {
    expect(manualReceiptHref({ ...preview, recipient: 'buyer!tag@example.test' }, starter))
      .toMatch(/^mailto:buyer%21tag@example\.test\?subject=/)
  })

  it('rejects subject line breaks', () => {
    expect(manualReceiptHref({ ...preview, subject: 'Receipt\r\nBcc: other@example.test' }, starter)).toBe('')
  })
})

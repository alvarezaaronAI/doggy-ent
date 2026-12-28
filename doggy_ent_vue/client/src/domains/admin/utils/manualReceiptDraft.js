export const MANUAL_RECEIPT_PREVIEW_MS = 15 * 60 * 1000
const starterId = 'suggested-received'
const singleMailbox = /^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/
const encode = value => encodeURIComponent(value).replace(/[!'()*]/g, character => '%' + character.charCodeAt(0).toString(16).toUpperCase())

export function manualReceiptHref(preview, selectedId) {
  // Saved templates can change event without changing ID; the built-in receipt cannot.
  if (selectedId !== starterId || preview?.templateId !== starterId
    || preview.sample !== false || !preview.previewProof) return ''
  const { recipient, subject, text } = preview
  if (typeof recipient !== 'string' || recipient.length > 254 || !singleMailbox.test(recipient)
    || typeof subject !== 'string' || !subject.trim() || /[\x00-\x1f\x7f]/.test(subject)
    || typeof text !== 'string' || !text.trim()) return ''
  try {
    // Keep the receipt and its order details out of the mailto URL.
    return 'mailto:' + encode(recipient).replace('%40', '@') + '?subject=' + encode(subject)
  } catch {
    return ''
  }
}

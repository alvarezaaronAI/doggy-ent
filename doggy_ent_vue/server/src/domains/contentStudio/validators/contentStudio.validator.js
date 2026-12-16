import { readFileSync } from 'node:fs'

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024
export const MAX_TEXT_LENGTH = 8000
export const MAX_REVISION = 2_147_483_647

export function studioError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode })
}

let slots
function getSlots() {
  if (slots) return slots
  try {
    const config = JSON.parse(readFileSync(new URL('../slots.json', import.meta.url), 'utf8'))
    if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error()
    const entries = Object.entries(config)
    if (!entries.length || entries.some(([id, kind]) =>
      id.length < 1 || id.length > 96 || /[^a-z0-9.-]/.test(id) || !['image', 'text'].includes(kind))) throw new Error()
    slots = new Map(entries)
    return slots
  } catch {
    throw studioError(503, 'Content Studio slots are unavailable.')
  }
}

export function getSlotKind(id) {
  const kind = getSlots().get(id)
  if (!kind) throw studioError(404, 'Content Studio slot not found.')
  return kind
}

export function isConfiguredItem({ id, kind }) {
  return getSlots().get(id) === kind
}

export const getSlotIds = () => [...getSlots().keys()]

export function validateWriteRevision(value) {
  if (typeof value !== 'string' || !value.length || value.length > 10 || /[^0-9]/.test(value)
    || (value.length > 1 && value[0] === '0') || Number(value) > MAX_REVISION) {
    throw studioError(400, 'A valid revision is required.')
  }
  return Number(value)
}

function validatePlainText(value, field) {
  if (typeof value !== 'string' || value.length > MAX_TEXT_LENGTH || !value.isWellFormed()
    || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) {
    throw studioError(400, `${field} must be plain text of up to ${MAX_TEXT_LENGTH} characters.`)
  }
  return value
}

export function validateText(body) {
  const text = validatePlainText(body?.text, 'Content')
  if (!text.trim()) throw studioError(400, 'Draft text cannot be blank.')
  return text
}

export function validateReview(body) {
  const { revision, status, feedback } = body ?? {}
  if (!Number.isInteger(revision) || revision < 1 || revision > MAX_REVISION) {
    throw studioError(400, 'A valid revision is required.')
  }
  if (!['approved', 'changes'].includes(status)) throw studioError(400, 'Choose an approved or changes status.')
  return { revision, status, feedback: validatePlainText(feedback, 'Feedback') }
}

export function requireEditable(item, kind, revision, isPartner = false) {
  if ((item?.revision ?? 0) !== revision || (item && item.kind !== kind) || revision === MAX_REVISION) {
    throw studioError(409, 'This draft changed. Refresh and try again.')
  }
  if (isPartner && item?.status === 'approved') throw studioError(403, 'Approved drafts cannot be edited by partners.')
}

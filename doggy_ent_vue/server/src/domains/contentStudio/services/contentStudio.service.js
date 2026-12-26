import { createHash, randomBytes } from 'node:crypto'
import { normalizeImage } from '../../media/utils/normalizeImage.js'
import * as repository from '../repositories/contentStudio.repository.js'
import {
  getSlotIds, getSlotKind, isConfiguredItem, MAX_IMAGE_BYTES, MAX_REVISION, requireEditable, studioError, validateReview, validateText,
} from '../validators/contentStudio.validator.js'

const INVITE_TTL = 7 * 24 * 60 * 60 * 1000
const hashInvite = token => createHash('sha256').update(token).digest()

export async function authorizePartner(token) {
  if (typeof token !== 'string' || token.length !== 43 || !/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(token)) {
    throw studioError(401, 'A valid Content Studio invite is required.')
  }
  const digest = hashInvite(token)
  const expiresAt = await repository.requirePartnerInvite(digest)
  return { digest, expiresAt }
}

export async function issueInvite() {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + INVITE_TTL)
  await repository.replaceInvite(hashInvite(token), expiresAt)
  return { token, expiresAt: expiresAt.toISOString() }
}

export const revokeInvite = () => repository.revokeInvite()

export async function getCollection(partner) {
  const [items, expiry] = await Promise.all([
    repository.listItems(getSlotIds()),
    partner ? partner.expiresAt : repository.getInviteExpiry(),
  ])
  return { items: items.filter(isConfiguredItem), inviteExpiresAt: expiry?.toISOString() ?? null }
}

export async function getImage(id, revision) {
  if (getSlotKind(id) !== 'image') throw studioError(404, 'Draft image not found.')
  const image = await repository.findImage(id, revision)
  if (!image) throw studioError(404, 'Draft image not found.')
  return image.bytes
}

export async function checkWrite(id, kind, revision, partner) {
  requireEditable(await repository.findWriteState(id), kind, revision, Boolean(partner))
}

export async function saveDraft({ id, kind, revision, partner, body, type }) {
  let content
  if (kind === 'image') {
    if (!Buffer.isBuffer(body) || !body.length) throw studioError(400, 'Choose a JPEG, PNG, or WebP image.')
    if (body.length > MAX_IMAGE_BYTES) throw studioError(413, 'Draft images must be 3 MB or smaller.')
    const { bytes, width, height } = await normalizeImage(body, type)
    content = { bytes, width, height, text: '' }
  } else {
    content = { text: validateText(body), width: null, height: null }
  }
  await repository.storeItem({ id, kind, revision, content, inviteDigest: partner?.digest })
}

export function reviewDraft(id, kind, body) {
  const review = validateReview(body)
  if (review.revision === MAX_REVISION) throw studioError(409, 'This draft changed. Refresh and try again.')
  return repository.reviewItem(id, kind, review)
}

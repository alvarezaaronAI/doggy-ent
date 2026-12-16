import { IMAGE_UPLOAD_TYPES } from '../../storefront/content/mediaRules.js'
import * as studio from '../services/contentStudio.service.js'
import { getSlotKind, studioError, validateWriteRevision } from '../validators/contentStudio.validator.js'

export async function requireContentInvite(req, _res, next) {
  const header = 'x-content-invite'
  const count = req.rawHeaders.filter((value, index) => index % 2 === 0 && value.toLowerCase() === header).length
  req.contentPartner = await studio.authorizePartner(count === 1 ? req.get(header) : undefined)
  next()
}

export async function collection(req, res) {
  res.json(await studio.getCollection(req.contentPartner))
}

export async function image(req, res) {
  const input = req.query.revision
  const revision = input === undefined ? undefined : validateWriteRevision(input)
  if (revision === 0) throw studioError(400, 'A preview revision must be at least 1.')
  const bytes = await studio.getImage(req.params.id, revision)
  res.type('image/webp').set('Content-Length', String(bytes.length)).end(bytes)
}

export async function prepareWrite(req, _res, next) {
  const { id } = req.params
  const kind = getSlotKind(id)
  const revision = validateWriteRevision(req.query.revision)
  const type = req.is(kind === 'image' ? IMAGE_UPLOAD_TYPES : 'application/json')
  if (!type) throw studioError(415, kind === 'image' ? 'Use a JPEG, PNG, or WebP image.' : 'Use an application/json body.')
  await studio.checkWrite(id, kind, revision, req.contentPartner)
  req.contentWrite = { id, kind, revision, type }
  next()
}

export async function save(req, res) {
  await studio.saveDraft({ ...req.contentWrite, partner: req.contentPartner, body: req.body })
  res.json({ success: true })
}

export function prepareReview(req, _res, next) {
  req.contentKind = getSlotKind(req.params.id)
  if (!req.is('application/json')) throw studioError(415, 'Use an application/json body.')
  next()
}

export async function review(req, res) {
  await studio.reviewDraft(req.params.id, req.contentKind, req.body)
  res.json({ success: true })
}

export async function issue(req, res) {
  const invite = await studio.issueInvite()
  res.type('json').end(JSON.stringify(invite))
}

export async function revoke(_req, res) {
  await studio.revokeInvite()
  res.json({ success: true })
}

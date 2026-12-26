import { createHash, timingSafeEqual } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { verifyAdminPassword } from '../utils/adminPassword.js'
import {
  readDirectory, staffCredential, saveInvitation, cancelInvitation, findInvitation, redeemInvitation,
} from '../repositories/adminAccounts.repository.js'

export class AdminAccountError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const invalid = () => new AdminAccountError(400, 'Check the email and invitation code, or ask for a new invitation.')
const digest = code => createHash('sha256').update(code).digest()

function validate(input, fields) {
  if (!input || Object.keys(input).length !== fields.length || fields.some(field => typeof input[field] !== 'string')) {
    throw new AdminAccountError(400, 'Check the required fields.')
  }
}

function invitationEmail({ email, code }) {
  const address = email.trim().toLowerCase()
  if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || !/^[a-f0-9]{48}$/.test(code)) throw invalid()
  return address
}

export async function listAdminAccounts(actor) {
  return { ...await readDirectory(new Date()), currentAdminId: actor }
}

export async function inviteAdmin(actor, input) {
  validate(input, ['email', 'name', 'code', 'currentPassword'])
  const email = invitationEmail(input)
  const name = input.name.trim()
  const password = input.currentPassword
  if (!name || name.length > 100 || /[\x00-\x1f\x7f]/.test(name) || !password || password.length > 128) {
    throw new AdminAccountError(400, 'Enter a name and your current admin password.')
  }
  const credential = await staffCredential(actor)
  const denied = new AdminAccountError(403, 'Confirm your current admin password and try again.')
  if (!credential?.password || !await verifyAdminPassword({ hash: credential.password, password })) throw denied
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
  try {
    const status = await saveInvitation({
      inviterId: actor, credential, name, email, expiresAt, digest: digest(input.code).toString('hex'),
    })
    if (status === 'taken') throw new AdminAccountError(409, 'That email already has an account. Use a separate staff email.')
    if (status !== 'created') throw denied
    return { expiresAt }
  } catch (error) {
    if (error.code === 'P2002') throw new AdminAccountError(409, 'An invitation already exists. Cancel it before inviting again.')
    throw error
  }
}

export async function revokeAdminInvitation(actor, input) {
  validate(input, ['id'])
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(input.id) || !await cancelInvitation(actor, input.id)) {
    throw new AdminAccountError(409, 'That invitation is no longer pending. Refresh the list.')
  }
}

export async function acceptAdminInvitation(input) {
  validate(input, ['email', 'code', 'password'])
  const email = invitationEmail(input)
  if (input.password.trim().length < 12 || input.password.length > 128) {
    throw new AdminAccountError(400, 'Use at least 12 characters, excluding leading and trailing spaces.')
  }
  const invitation = await findInvitation(email)
  if (!invitation) throw invalid()
  const saved = JSON.parse(invitation.value)
  if (saved.email !== email || !timingSafeEqual(digest(input.code), Buffer.from(saved.digest, 'hex'))) throw invalid()
  try {
    if (!await redeemInvitation(invitation, await hashPassword(input.password))) throw invalid()
  } catch (error) {
    if (error.code === 'P2002') throw invalid()
    throw error
  }
}

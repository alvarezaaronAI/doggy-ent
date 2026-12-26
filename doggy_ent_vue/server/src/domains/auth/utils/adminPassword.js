import { verifyPassword } from 'better-auth/crypto'
import bcrypt from 'bcryptjs'

// Bootstrap imports bcrypt. Invited staff use Better Auth's native password hash.
export function verifyAdminPassword({ hash, password }) {
  return /^\$2[aby]\$/.test(hash)
    ? bcrypt.compare(password, hash) : verifyPassword({ hash, password })
}

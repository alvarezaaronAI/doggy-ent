import {
  listAdminAccounts, inviteAdmin, revokeAdminInvitation, acceptAdminInvitation, AdminAccountError,
} from '../services/adminAccounts.service.js'

function handle(action, status = 200) {
  return async (req, res) => {
    try {
      const data = await action(req)
      return res.status(status).json({ success: true, ...data })
    } catch (error) {
      if (error instanceof AdminAccountError) return res.status(error.status).json({ success: false, message: error.message })
      return res.status(500).json({ success: false, message: 'Unable to complete the staff account request.' })
    }
  }
}

export const directory = handle(req => listAdminAccounts(req.admin.id))
export const invite = handle(req => inviteAdmin(req.admin.id, req.body), 201)
export const revoke = handle(req => revokeAdminInvitation(req.admin.id, req.body))
export const accept = handle(req => acceptAdminInvitation(req.body), 201)

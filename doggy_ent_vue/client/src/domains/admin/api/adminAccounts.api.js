import { fetchApi, parseJsonResponse } from '@shared/api/http.js'

async function request(path, body) {
  const response = await fetchApi(path, {
    cache: 'no-store',
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  const result = await parseJsonResponse(response, 'Unable to complete the admin account request.')
  if (!result?.success) throw new Error('Unable to confirm the admin account request.')
  return result
}

const base = '/api/admin/accounts'
export const fetchDirectory = () => request(base)
export const createInvitation = data => request(base + '/invitations', data)
export const revokeInvitation = id => request(base + '/invitations/revoke', { id })
export const acceptInvitation = data => request('/api/auth/accept-invitation', data)

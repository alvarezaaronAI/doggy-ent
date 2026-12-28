import { fetchApi, parseJsonResponse } from '@shared/api/http.js'
import { prepareGatewayImage } from '../utils/prepareGatewayImage.js'

export function studioApi(invite = null) {
  const partner = invite !== null
  const base = partner ? '/api/content-studio' : '/api/admin/content-studio'
  const request = async (path, method = 'GET', value) => {
    const binary = value instanceof Blob
    const headers = partner ? { 'x-content-invite': invite } : {}
    if (value !== undefined) headers['Content-Type'] = binary ? value.type : 'application/json'
    const response = await fetchApi(base + path, {
      method, headers, cache: 'no-store', redirect: 'error',
      body: binary ? value : JSON.stringify(value),
    })
    if (response.ok && response.headers.get('content-type') === 'image/webp') return response.blob()
    if (response.status === 401 || response.status === 403) {
      throw new Error(partner ? 'Access denied. Check your code or request a new one.' : 'Please sign in to Admin again.')
    }
    if (response.status === 409) throw new Error('Someone changed this item. Refresh the checklist before trying again.')
    if (response.status === 413) throw new Error('That file is too large. Export a smaller version and try again.')
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Content Studio is unavailable. Try again shortly.')
    return parseJsonResponse(response, 'Content Studio could not complete your request.')
  }
  return {
    list: () => request(''),
    image: item => request('/' + item.id + '/image?revision=' + item.revision),
    submit: async (item, revision, value) => {
      const body = item.kind === 'image' ? await prepareGatewayImage(value) : { text: value.trim() }
      return request('/' + item.id + '?revision=' + revision, 'PUT', body)
    },
    ...(!partner && {
      invite: () => request('/invite', 'POST'),
      revoke: () => request('/invite', 'DELETE'),
      review: (item, status, feedback) => request('/' + item.id + '/review', 'POST', {
        revision: item.revision, status, feedback: feedback.trim(),
      }),
    }),
  }
}

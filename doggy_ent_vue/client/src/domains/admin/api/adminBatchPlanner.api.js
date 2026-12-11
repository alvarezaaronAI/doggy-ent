import { fetchApi, parseJsonResponse } from '@shared/api/http.js'

async function request(path, options = {}) {
  const response = await fetchApi('/api/admin/batch-planner' + path, { cache: 'no-store', ...options })
  try {
    const data = await parseJsonResponse(response, 'Batch Planner is unavailable.')
    if (data?.success !== true || !data.result) throw new Error('Batch Planner returned an unexpected response.')
    return data.result
  } catch (error) {
    error.status = response.status
    throw error
  }
}

const post = (path, body) => request(path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
})
export const loadBatchWorkspace = () => request('')
export const receiveMeat = body => post('/receipts', body)
export const postBatch = body => post('/batches', body)
export const startWeighIn = body => post('/weigh-ins', body)
export const finishWeighIn = (id, body) => post('/weigh-ins/' + encodeURIComponent(id) + '/finish', body)

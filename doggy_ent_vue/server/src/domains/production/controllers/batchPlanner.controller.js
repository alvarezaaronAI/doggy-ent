import { batchPlanner } from '../services/batchPlanner.service.js'

export async function getBatchWorkspace(_req, res) {
  return res.json({ success: true, result: await batchPlanner.getWorkspace() })
}

export async function postMeatReceipt(req, res) {
  const result = await batchPlanner.receive(req.body, req.admin.id)
  return res.status(result.replayed ? 200 : 201).json({ success: true, result })
}

export async function postProductionBatch(req, res) {
  const result = await batchPlanner.post(req.body, req.admin.id)
  return res.status(result.replayed ? 200 : 201).json({ success: true, result })
}

export async function startBatchWeighIn(req, res) {
  const result = await batchPlanner.startWeighIn(req.body, req.admin.id)
  return res.status(result.replayed ? 200 : 201).json({ success: true, result })
}

export async function finishBatchWeighIn(req, res) {
  const result = await batchPlanner.finishWeighIn(req.params.id, req.body, req.admin.id)
  return res.json({ success: true, result })
}

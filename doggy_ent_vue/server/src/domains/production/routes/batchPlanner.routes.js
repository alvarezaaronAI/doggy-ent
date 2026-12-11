import { Router } from 'express'
import { requireAdminAuth } from '../../../app/middleware/auth/requireAdminAuth.js'
import { finishBatchWeighIn, getBatchWorkspace, postMeatReceipt, postProductionBatch, startBatchWeighIn } from '../controllers/batchPlanner.controller.js'

const router = Router()
router.use(requireAdminAuth)
router.get('/', getBatchWorkspace)
router.post('/receipts', postMeatReceipt)
router.post('/batches', postProductionBatch)
router.post('/weigh-ins', startBatchWeighIn)
router.post('/weigh-ins/:id/finish', finishBatchWeighIn)

export default router

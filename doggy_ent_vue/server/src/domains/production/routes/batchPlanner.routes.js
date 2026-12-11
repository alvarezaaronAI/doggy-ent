import { Router } from 'express'
import { requireAdminAuth } from '../../../app/middleware/auth/requireAdminAuth.js'
import { getBatchWorkspace, postMeatReceipt, postProductionBatch } from '../controllers/batchPlanner.controller.js'

const router = Router()
router.use(requireAdminAuth)
router.get('/', getBatchWorkspace)
router.post('/receipts', postMeatReceipt)
router.post('/batches', postProductionBatch)

export default router

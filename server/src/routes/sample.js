import { Router } from 'express';
import { authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sampleDataStatus, loadSampleData, removeSampleData } from '../services/sampleData.js';

/** Ten sample customers across the group companies, for training. Directors and admins only. */
const router = Router();

router.get('/', authorize('companies', 'update'), asyncHandler(async (_req, res) => res.json(await sampleDataStatus())));
router.post('/', authorize('companies', 'update'), asyncHandler(async (req, res) => res.json(await loadSampleData(req.user))));
router.delete('/', authorize('companies', 'delete'), asyncHandler(async (_req, res) => res.json(await removeSampleData())));

export default router;

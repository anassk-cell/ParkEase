import { Router } from 'express';
import {
  applyBlockPlan,
  createBlock,
  getBlockPlanningOverview,
  updateBlock,
} from '../controllers/blockPlanningController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', getBlockPlanningOverview);
router.post('/apply', protect, authorize('operator', 'admin'), applyBlockPlan);
router.post('/blocks', protect, authorize('operator', 'admin'), createBlock);
router.patch('/blocks/:id', protect, authorize('operator', 'admin'), updateBlock);

export default router;

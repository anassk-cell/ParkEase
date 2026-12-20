import { Router } from 'express';
import { createSlot, getSlots, logParkingMovement, updateSlotStatus } from '../controllers/slotController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', getSlots);
router.post('/', protect, authorize('operator', 'admin'), createSlot);
router.patch('/:id', protect, authorize('operator', 'admin'), updateSlotStatus);
router.post('/activity', protect, authorize('operator', 'admin'), logParkingMovement);

export default router;

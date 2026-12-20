import { Router } from 'express';
import {
  cancelReservation,
  createReservation,
  getRecentActivity,
  getReservations,
  updateReservationStatus,
} from '../controllers/reservationController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', protect, getReservations);
router.post('/', protect, createReservation);
router.patch('/:id/cancel', protect, cancelReservation);
router.patch('/:id/status', protect, authorize('operator', 'admin'), updateReservationStatus);
router.get('/activity/feed', protect, getRecentActivity);

export default router;

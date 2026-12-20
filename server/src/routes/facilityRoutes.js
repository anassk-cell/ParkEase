import { Router } from 'express';
import {
  createFacility,
  deleteFacility,
  getFacilities,
  getFacilityById,
  getMmrBoundary,
  updateFacility,
} from '../controllers/facilityController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/mmr/boundary', getMmrBoundary);
router.get('/', getFacilities);
router.get('/:id', getFacilityById);
router.post('/', protect, authorize('operator', 'admin'), createFacility);
router.patch('/:id', protect, authorize('operator', 'admin'), updateFacility);
router.delete('/:id', protect, authorize('admin'), deleteFacility);

export default router;

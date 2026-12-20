import { Router } from 'express';
import { getAdminAnalytics, getUsers, updateUserByAdmin } from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorize('admin'));
router.get('/analytics', getAdminAnalytics);
router.get('/users', getUsers);
router.patch('/users/:id', updateUserByAdmin);

export default router;

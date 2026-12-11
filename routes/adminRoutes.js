import { Router } from 'express';
import {
  getDealers,
  getDealerById,
  approveDealer,
  rejectDealer,
  suspendDealer,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isAdmin } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, isAdmin);
router.get('/dealers', getDealers);
router.get('/dealers/:id', getDealerById);
router.patch('/dealers/:id/approve', approveDealer);
router.patch('/dealers/:id/reject', rejectDealer);
router.patch('/dealers/:id/suspend', suspendDealer);

export default router;

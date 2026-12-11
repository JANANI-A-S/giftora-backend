import { Router } from 'express';
import {
  getVerificationStatus,
  getDealerDashboard,
  updateDealerProfile,
} from '../controllers/dealerController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isDealerUser } from '../middleware/accountTypeMiddleware.js';
import { requireApprovedDealer } from '../middleware/dealerApprovalMiddleware.js';

const router = Router();

router.use(protect, isDealerUser);
router.get('/verification-status', getVerificationStatus);
router.get('/dashboard', requireApprovedDealer, getDealerDashboard);
router.put('/profile', requireApprovedDealer, updateDealerProfile);

export default router;

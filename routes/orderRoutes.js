import { Router } from 'express';
import {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isCorporateUser, isDealerUser, requireAccountType } from '../middleware/accountTypeMiddleware.js';
import { requireApprovedDealer } from '../middleware/dealerApprovalMiddleware.js';
import { validateRequest } from '../middleware/validationMiddleware.js';
import { orderSchema } from '../validators/orderValidator.js';

const router = Router();

router.use(protect, requireAccountType('CORPORATE_COMPANY', 'GIFTING_BUSINESS_DEALER'), requireApprovedDealer);
router.post('/', isCorporateUser, validateRequest(orderSchema), createOrder);
router.get('/', getOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', isDealerUser, updateOrderStatus);
router.post('/:id/cancel', isCorporateUser, cancelOrder);

export default router;

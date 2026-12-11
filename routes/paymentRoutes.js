import { Router } from 'express';
import {
  initiatePayment,
  getPayments,
  downloadInvoicePDF,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isCorporateUser } from '../middleware/accountTypeMiddleware.js';

const router = Router();

router.use(protect, isCorporateUser);
router.post('/initiate', initiatePayment);
router.get('/', getPayments);
router.get('/:id/invoice', downloadInvoicePDF);

export default router;

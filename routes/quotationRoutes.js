import { Router } from 'express';
import {
  createQuotation,
  getQuotations,
  getQuotationById,
  updateQuotation,
  approveQuotation,
  downloadQuotationPDF,
} from '../controllers/quotationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isCorporateUser, requireAccountType } from '../middleware/accountTypeMiddleware.js';
import { requireApprovedDealer } from '../middleware/dealerApprovalMiddleware.js';
import { validateRequest } from '../middleware/validationMiddleware.js';
import { quotationSchema } from '../validators/quotationValidator.js';

const router = Router();

router.use(protect, requireAccountType('CORPORATE_COMPANY', 'GIFTING_BUSINESS_DEALER'), requireApprovedDealer);
router.post('/', isCorporateUser, validateRequest(quotationSchema), createQuotation);
router.get('/', getQuotations);
router.get('/:id', getQuotationById);
router.put('/:id', updateQuotation);
router.post('/:id/approve', isCorporateUser, approveQuotation);
router.get('/:id/pdf', downloadQuotationPDF);

export default router;

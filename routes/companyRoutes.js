import { Router } from 'express';
import {
  getCompanies,
  createCompany,
  getCompanyById,
  updateCompany,
  addDeliveryAddress,
} from '../controllers/companyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isCorporateUser } from '../middleware/accountTypeMiddleware.js';
import { validateRequest } from '../middleware/validationMiddleware.js';
import { companySchema } from '../validators/companyValidator.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect, isCorporateUser);
router.get('/', getCompanies);
router.post('/', validateRequest(companySchema), createCompany);
router.get('/:id', getCompanyById);
router.put('/:id', upload.single('logo'), updateCompany);
router.post('/:id/delivery-addresses', addDeliveryAddress);

export default router;

import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isAdmin } from '../middleware/roleMiddleware.js';
import { isDealerUser } from '../middleware/accountTypeMiddleware.js';
import { requireApprovedDealer } from '../middleware/dealerApprovalMiddleware.js';
import { validateRequest } from '../middleware/validationMiddleware.js';
import { productSchema } from '../validators/productValidator.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = Router();

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post(
  '/',
  protect,
  isDealerUser,
  requireApprovedDealer,
  upload.single('image'),
  validateRequest(productSchema),
  createProduct
);
router.put(
  '/:id',
  protect,
  isDealerUser,
  requireApprovedDealer,
  upload.single('image'),
  updateProduct
);
router.delete('/:id', protect, isAdmin, deleteProduct);

export default router;

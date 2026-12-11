import { Router } from 'express';
import { getSuppliers, createSupplier, updateSupplier } from '../controllers/supplierController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isAdmin } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, isAdmin);
router.get('/', getSuppliers);
router.post('/', createSupplier);
router.put('/:id', updateSupplier);

export default router;

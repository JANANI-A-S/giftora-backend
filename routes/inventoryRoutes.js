import { Router } from 'express';
import { getInventoryOverview, updateStock } from '../controllers/inventoryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isAdmin } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, isAdmin);
router.get('/', getInventoryOverview);
router.patch('/:productId', updateStock);

export default router;

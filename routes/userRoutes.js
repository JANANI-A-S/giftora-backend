import { Router } from 'express';
import { getUsers, updateUserRoleOrStatus, createAdminUser } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isAdmin, isSuperAdmin } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect, isAdmin);
router.get('/', getUsers);
router.post('/admin', isSuperAdmin, createAdminUser);
router.patch('/:id', updateUserRoleOrStatus);

export default router;

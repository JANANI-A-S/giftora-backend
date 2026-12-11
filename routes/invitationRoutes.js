import { Router } from 'express';
import {
  inviteEmployee,
  listCompanyInvitations,
  acceptInvitationCheck,
} from '../controllers/employeeAuthController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isCompanyHR } from '../middleware/roleMiddleware.js';
import { validateRequest } from '../middleware/validationMiddleware.js';
import { inviteEmployeeSchema } from '../validators/employeeValidator.js';

const router = Router();

router.post('/accept', acceptInvitationCheck);
router.use(protect, isCompanyHR);
router.get('/', listCompanyInvitations);
router.post('/', validateRequest(inviteEmployeeSchema), inviteEmployee);

export default router;

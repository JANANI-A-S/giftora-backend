import { Router } from 'express';
import {
  getEmployees,
  addEmployee,
  submitGiftRequest,
  getMyEmployeeProfile,
} from '../controllers/employeeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isCorporateUser } from '../middleware/accountTypeMiddleware.js';

const router = Router();

router.use(protect, isCorporateUser);
router.get('/me', getMyEmployeeProfile);
router.post('/gift-requests', submitGiftRequest);
router.get('/', getEmployees);
router.post('/', addEmployee);

export default router;

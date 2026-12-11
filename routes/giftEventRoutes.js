import { Router } from 'express';
import {
  getGiftEvents,
  createGiftEvent,
  deleteGiftEvent,
} from '../controllers/giftEventController.js';
import { protect } from '../middleware/authMiddleware.js';
import { isCorporateUser } from '../middleware/accountTypeMiddleware.js';

const router = Router();

router.use(protect, isCorporateUser);
router.get('/', getGiftEvents);
router.post('/', createGiftEvent);
router.delete('/:id', deleteGiftEvent);

export default router;

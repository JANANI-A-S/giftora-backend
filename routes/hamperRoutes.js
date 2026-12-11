import { Router } from 'express';
import {
  createHamper,
  getHampers,
  getHamperById,
  updateHamper,
  deleteHamper,
} from '../controllers/hamperController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.post('/', createHamper);
router.get('/', getHampers);
router.get('/:id', getHamperById);
router.put('/:id', updateHamper);
router.delete('/:id', deleteHamper);

export default router;

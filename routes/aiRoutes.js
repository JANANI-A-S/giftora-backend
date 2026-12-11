import { Router } from 'express';
import {
  getRecommendations,
  optimizeBudget,
  generateHamper,
  analyzeSustainability,
} from '../controllers/aiController.js';

const router = Router();

router.post('/recommendations', getRecommendations);
router.post('/budget-optimize', optimizeBudget);
router.post('/generate-hamper', generateHamper);
router.post('/sustainability-analysis', analyzeSustainability);

export default router;

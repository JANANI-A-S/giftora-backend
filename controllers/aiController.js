import { callAIService } from '../services/aiIntegrationService.js';

export const getRecommendations = async (req, res, next) => {
  try {
    const result = await callAIService('/ai/recommendations', req.body, true);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const optimizeBudget = async (req, res, next) => {
  try {
    const result = await callAIService('/ai/budget-optimize', req.body, true);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const generateHamper = async (req, res, next) => {
  try {
    const result = await callAIService('/ai/generate-hamper', req.body, true);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const analyzeSustainability = async (req, res, next) => {
  try {
    const result = await callAIService('/ai/sustainability-analysis', req.body, false);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

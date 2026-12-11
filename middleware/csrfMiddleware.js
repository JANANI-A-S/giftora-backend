import { ApiError } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const CSRF_EXEMPT_PATHS = new Set([
  '/api/v1/auth/login',
  '/api/v1/auth/google',
  '/api/v1/auth/google/complete',
  '/api/v1/auth/register/corporate',
  '/api/v1/auth/register/dealer',
  '/api/v1/auth/verify-email',
  '/api/v1/auth/resend-verification',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/v1/ai/recommendations',
  '/api/v1/ai/budget-optimize',
  '/api/v1/ai/generate-hamper',
  '/api/v1/ai/sustainability-analysis',
]);

export const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  if (CSRF_EXEMPT_PATHS.has(req.originalUrl.split('?')[0])) return next();

  const hasAuthCookie = Boolean(req.cookies?.giftora_access || req.cookies?.giftora_refresh);
  if (!hasAuthCookie) {
    return next();
  }

  const cookieToken = req.cookies?.giftora_csrf;
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(new ApiError(403, 'CSRF validation failed. Missing or mismatched X-CSRF-Token.'));
  }

  next();
};

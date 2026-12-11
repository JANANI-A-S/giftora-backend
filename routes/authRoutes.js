import { Router } from 'express';
import {
  getCsrf,
  registerCorporate,
  registerDealer,
  login,
  getMe,
  refresh,
  logout,
  logoutAll,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  toggleWishlist,
} from '../controllers/authController.js';
import {
  googleSignIn,
  completeGoogleOnboarding,
} from '../controllers/googleAuthController.js';

import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validationMiddleware.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';
import { dealerUpload } from '../middleware/uploadMiddleware.js';

import {
  loginSchema,
  googleTokenSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '../validators/authValidator.js';
import { corporateRegisterSchema } from '../validators/companyValidator.js';
import { dealerRegisterSchema } from '../validators/dealerValidator.js';

const router = Router();

// CSRF token initialization
router.get('/csrf', getCsrf);

// Email + Password Registrations
router.post(
  '/register/corporate',
  authLimiter,
  validateRequest(corporateRegisterSchema),
  registerCorporate
);
router.post(
  '/register/dealer',
  authLimiter,
  dealerUpload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'gstCertificate', maxCount: 1 },
    { name: 'businessRegistration', maxCount: 1 },
    { name: 'supportingDocuments', maxCount: 3 },
  ]),
  validateRequest(dealerRegisterSchema),
  registerDealer
);

// Login & Google OAuth
router.post('/login', authLimiter, validateRequest(loginSchema), login);
router.post('/google', authLimiter, validateRequest(googleTokenSchema), googleSignIn);
router.post(
  '/google/complete',
  authLimiter,
  dealerUpload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'gstCertificate', maxCount: 1 },
    { name: 'businessRegistration', maxCount: 1 },
    { name: 'supportingDocuments', maxCount: 3 },
  ]),
  completeGoogleOnboarding
);

// Session Management
router.get('/me', protect, getMe);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/logout-all', protect, logoutAll);

// Email Verification
router.post('/verify-email', validateRequest(verifyEmailSchema), verifyEmail);
router.post('/resend-verification', authLimiter, validateRequest(resendVerificationSchema), resendVerification);

// Password Management
router.post('/forgot-password', authLimiter, validateRequest(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authLimiter, validateRequest(resetPasswordSchema), resetPassword);
router.post('/change-password', protect, validateRequest(changePasswordSchema), changePassword);

// Wishlist toggle
router.post('/wishlist/:productId', protect, toggleWishlist);

export default router;

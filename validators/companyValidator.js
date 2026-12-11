import { z } from 'zod';
import { strongPasswordSchema } from './authValidator.js';

export const corporateRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required'),
    email: z.string().trim().email('Official email is required'),
    phone: z.string().trim().min(7, 'Phone number is required'),
    password: strongPasswordSchema,
    confirmPassword: z.string(),
    companyName: z.string().trim().min(2, 'Company name is required'),
    website: z.string().trim().optional().default(''),
    industry: z.string().trim().min(2, 'Industry is required'),
    companyEmail: z.string().trim().email('Valid company email is required'),
    companyPhone: z.string().trim().min(7, 'Company phone is required'),
    GSTIN: z.string().trim().optional().default(''),
    address: z.string().trim().min(4, 'Company address is required'),
    city: z.string().trim().min(2, 'City is required'),
    state: z.string().trim().min(2, 'State is required'),
    pinCode: z.string().trim().min(4, 'PIN code is required'),
    agreeTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms and Conditions' }),
    }),
    agreePrivacy: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Privacy Policy' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const googleCorporateCompleteSchema = z.object({
  googleSetupToken: z.string().min(10, 'Google verification session is required'),
  accountType: z.literal('CORPORATE_COMPANY'),
  phone: z.string().trim().min(7, 'Phone number is required'),
  companyName: z.string().trim().min(2, 'Company name is required'),
  website: z.string().trim().optional().default(''),
  industry: z.string().trim().min(2, 'Industry is required'),
  companyEmail: z.string().trim().email('Valid company email is required'),
  companyPhone: z.string().trim().min(7, 'Company phone is required'),
  GSTIN: z.string().trim().optional().default(''),
  address: z.string().trim().min(4, 'Company address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pinCode: z.string().trim().min(4, 'PIN code is required'),
});

export const companySchema = z.object({
  companyName: z.string().trim().min(2, 'Company name is required'),
  companyEmail: z.string().trim().email('Valid company email is required').optional(),
  email: z.string().trim().email('Valid company email is required').optional(),
  phone: z.string().trim().optional().default(''),
  GSTIN: z.string().trim().optional().default(''),
  gstNumber: z.string().trim().optional().default(''),
  industry: z.string().trim().optional().default('Enterprise'),
  annualGiftingBudget: z.coerce.number().min(0).optional().default(500000),
});

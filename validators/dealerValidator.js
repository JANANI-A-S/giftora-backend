import { z } from 'zod';
import { strongPasswordSchema } from './authValidator.js';

export const dealerRegisterSchema = z
  .object({
    businessName: z.string().trim().min(2, 'Business name is required'),
    businessType: z.string().trim().min(2, 'Business type is required'),
    businessEmail: z.string().trim().email('Valid business email is required'),
    businessPhone: z.string().trim().min(7, 'Business phone is required'),
    website: z.string().trim().optional().default(''),
    GSTIN: z.string().trim().optional().default(''),
    registrationNumber: z.string().trim().optional().default(''),
    address: z.string().trim().min(4, 'Business address is required'),
    city: z.string().trim().min(2, 'City is required'),
    state: z.string().trim().min(2, 'State is required'),
    pinCode: z.string().trim().min(4, 'PIN code is required'),
    ownerName: z.string().trim().min(2, 'Owner name is required'),
    email: z.string().trim().email('Official email is required'),
    phone: z.string().trim().min(7, 'Phone number is required'),
    password: strongPasswordSchema,
    confirmPassword: z.string(),
    productCategories: z.union([z.array(z.string()), z.string()]).optional().default([]),
    description: z.string().trim().min(10, 'Business description must be at least 10 characters'),
    yearsOfExperience: z.coerce.number().min(0).default(1),
    productSpecialization: z.string().trim().optional().default(''),
    sustainabilityPractices: z.string().trim().optional().default(''),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const googleDealerCompleteSchema = z.object({
  googleSetupToken: z.string().min(10, 'Google verification session is required'),
  accountType: z.literal('GIFTING_BUSINESS_DEALER'),
  businessName: z.string().trim().min(2, 'Business name is required'),
  businessType: z.string().trim().min(2, 'Business type is required'),
  businessEmail: z.string().trim().email('Valid business email is required'),
  businessPhone: z.string().trim().min(7, 'Business phone is required'),
  website: z.string().trim().optional().default(''),
  GSTIN: z.string().trim().optional().default(''),
  registrationNumber: z.string().trim().optional().default(''),
  address: z.string().trim().min(4, 'Business address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pinCode: z.string().trim().min(4, 'PIN code is required'),
  phone: z.string().trim().min(7, 'Phone number is required'),
  productCategories: z.union([z.array(z.string()), z.string()]).optional().default([]),
  description: z.string().trim().min(10, 'Business description must be at least 10 characters'),
  yearsOfExperience: z.coerce.number().min(0).default(1),
  productSpecialization: z.string().trim().optional().default(''),
  sustainabilityPractices: z.string().trim().optional().default(''),
});

export const dealerDecisionSchema = z.object({
  reviewNotes: z.string().trim().optional().default(''),
});

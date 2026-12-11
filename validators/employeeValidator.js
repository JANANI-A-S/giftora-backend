import { z } from 'zod';
import { strongPasswordSchema } from './authValidator.js';

export const inviteEmployeeSchema = z.object({
  email: z.string().trim().email('Employee work email is required'),
  department: z.string().trim().optional().default('General'),
  designation: z.string().trim().optional().default('Team Member'),
});

export const employeeRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required'),
    email: z.string().trim().email('Official work email is required'),
    phone: z.string().trim().min(7, 'Phone number is required'),
    password: strongPasswordSchema,
    confirmPassword: z.string(),
    invitationCode: z.string().trim().optional().default(''),
    invitationToken: z.string().trim().optional().default(''),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => Boolean(data.invitationCode || data.invitationToken), {
    message: 'A valid company invitation code or invitation link token is required',
    path: ['invitationCode'],
  });

import { z } from 'zod';

export const quotationSchema = z.object({
  companyId: z.string().optional(),
  occasion: z.string().trim().optional().default('Corporate Gifting'),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
      })
    )
    .min(1, 'At least one product is required'),
  shippingCity: z.string().trim().optional().default('Bengaluru'),
  validityDays: z.coerce.number().int().min(1).max(90).optional().default(15),
  notes: z.string().trim().optional().default(''),
});

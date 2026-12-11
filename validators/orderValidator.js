import { z } from 'zod';

export const orderSchema = z.object({
  companyId: z.string().optional(),
  quotationId: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
      })
    )
    .min(1, 'Order must contain at least one item'),
  deliveryAddresses: z
    .array(
      z.object({
        label: z.string().optional().default('Primary Hub'),
        address: z.string().min(4),
        city: z.string().min(2),
        state: z.string().optional().default(''),
        postalCode: z.string().optional().default(''),
        allocatedUnits: z.coerce.number().int().min(1),
      })
    )
    .min(1, 'At least one delivery address is required'),
});

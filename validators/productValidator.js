import { z } from 'zod';

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  category: z.string().min(1, 'Category ID is required'),
  price: z.coerce.number().positive('Price must be positive'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative').default(100),
  lowStockThreshold: z.coerce.number().int().min(0).optional().default(50),
  supplierId: z.string().optional().nullable(),
  materials: z.union([z.array(z.string()), z.string()]).optional(),
  packaging: z.string().trim().optional().default('Recycled Kraft Box'),
  ecoScore: z.coerce.number().min(0).max(100).optional().default(80),
  carbonFootprintEstimate: z.coerce.number().min(0).optional().default(1.2),
  recyclable: z.coerce.boolean().optional().default(true),
  biodegradable: z.coerce.boolean().optional().default(false),
  occasions: z.union([z.array(z.string()), z.string()]).optional(),
  recipientTypes: z.union([z.array(z.string()), z.string()]).optional(),
  images: z.array(z.string()).optional(),
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrderTotals, getBulkDiscountPercent } from '../services/pricingService.js';

test('Bulk discount slabs calculate accurately', () => {
  assert.equal(getBulkDiscountPercent(10), 0);
  assert.equal(getBulkDiscountPercent(50), 6);
  assert.equal(getBulkDiscountPercent(150), 10);
  assert.equal(getBulkDiscountPercent(300), 14);
  assert.equal(getBulkDiscountPercent(500), 18);
});

test('Server-side quotation pricing calculates subtotal, discount, GST, and shipping', () => {
  const result = calculateOrderTotals({
    resolvedItems: [
      { product: { _id: 'p1', name: 'Bamboo Flask', price: 500 }, quantity: 150 },
    ],
    shippingCity: 'Bengaluru',
    gstRate: 18,
  });

  assert.equal(result.subtotal, 75000);
  assert.equal(result.discountPercent, 10);
  assert.equal(result.discount, 7500);
  assert.equal(result.gstAmount, 12150); // 18% of 67,500
  assert.equal(result.shippingCost, 4200); // 150 * 35 * 0.8
  assert.equal(result.grandTotal, 83850);
});

export const getBulkDiscountPercent = (totalQuantity) => {
  if (totalQuantity >= 500) return 18;
  if (totalQuantity >= 250) return 14;
  if (totalQuantity >= 100) return 10;
  if (totalQuantity >= 50) return 6;
  if (totalQuantity >= 20) return 3;
  return 0;
};

export const estimateShippingCost = (totalQuantity, city = 'Bengaluru') => {
  const metros = ['bengaluru', 'bangalore', 'mumbai', 'delhi', 'hyderabad', 'chennai', 'pune'];
  const isMetro = metros.some((m) => city.toLowerCase().includes(m));
  const perUnit = isMetro ? 35 : 55;
  const scale = totalQuantity >= 250 ? 0.65 : totalQuantity >= 100 ? 0.8 : 1;
  return Math.round(totalQuantity * perUnit * scale);
};

export const calculateOrderTotals = ({ resolvedItems, shippingCity = 'Bengaluru', gstRate = 18 }) => {
  let subtotal = 0;
  let totalQuantity = 0;

  const lineItems = resolvedItems.map(({ product, quantity }) => {
    const unitPrice = Number(product.price);
    const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
    subtotal += lineTotal;
    totalQuantity += quantity;

    return {
      productId: product._id,
      name: product.name,
      quantity,
      unitPrice,
      lineTotal,
    };
  });

  const discountPercent = getBulkDiscountPercent(totalQuantity);
  const discount = Math.round(subtotal * (discountPercent / 100) * 100) / 100;
  const taxableAmount = Math.max(0, subtotal - discount);
  const gstAmount = Math.round(taxableAmount * (gstRate / 100) * 100) / 100;
  const shippingCost = estimateShippingCost(totalQuantity, shippingCity);
  const grandTotal = Math.round((taxableAmount + gstAmount + shippingCost) * 100) / 100;

  return {
    lineItems,
    totalQuantity,
    subtotal,
    discountPercent,
    discount,
    gstRate,
    gstAmount,
    shippingCost,
    grandTotal,
  };
};

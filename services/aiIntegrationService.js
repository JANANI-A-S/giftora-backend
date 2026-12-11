import Product from '../Models/Product.js';

const AI_URL = () => process.env.AI_SERVICE_URL || 'http://localhost:8000';

const serializeProductForAI = (p) => ({
  id: p._id.toString(),
  name: p.name,
  description: p.description || '',
  category: p.categoryName || p.category?.name || 'General',
  price: Number(p.price),
  stock: Number(p.stock || 0),
  materials: p.materials || [],
  packaging: p.packaging || 'Recycled Kraft Box',
  ecoScore: Number(p.ecoScore || 75),
  carbonFootprintEstimate: Number(p.carbonFootprintEstimate || 1.2),
  recyclable: Boolean(p.recyclable),
  biodegradable: Boolean(p.biodegradable),
  occasions: p.occasions || [],
  recipientTypes: p.recipientTypes || [],
  images: p.images || [],
  availability: p.availability || 'In Stock',
});

const getBulkDiscount = (qty) => {
  if (qty >= 500) return 18;
  if (qty >= 250) return 14;
  if (qty >= 100) return 10;
  if (qty >= 50) return 6;
  if (qty >= 20) return 3;
  return 0;
};

// Deterministic fallback only if Python FastAPI AI service is offline
const fallbackRecommend = (products, payload) => {
  const qty = Number(payload.quantity || 50);
  const budget = Number(payload.budgetPerRecipient || 800);
  const disc = getBulkDiscount(qty);
  const factor = 1 - disc / 100;

  const ranked = products
    .map((p) => {
      const discountedUnitPrice = Math.round(p.price * factor * 100) / 100;
      const withinBudget = discountedUnitPrice <= budget;
      const ecoWeight = payload.sustainabilityPreference === 'strict' ? 0.5 : 0.35;
      const budgetScore = withinBudget ? 0.9 - Math.abs(budget - discountedUnitPrice) / Math.max(budget, 1) * 0.3 : 0.3;
      const matchScore = Math.min(98, Math.round((budgetScore * 0.55 + (p.ecoScore / 100) * ecoWeight + 0.1) * 100));
      return {
        productId: p.id,
        name: p.name,
        category: p.category,
        unitPrice: p.price,
        discountedUnitPrice,
        estimatedTotalCost: Math.round(discountedUnitPrice * qty * 100) / 100,
        ecoScore: p.ecoScore,
        carbonFootprintEstimate: p.carbonFootprintEstimate,
        materials: p.materials,
        packaging: p.packaging,
        recyclable: p.recyclable,
        biodegradable: p.biodegradable,
        images: p.images,
        matchScore,
        explanation: `Selected for ${payload.occasion || 'Corporate Gifting'} (${p.ecoScore}/100 eco score, ${disc}% bulk slab applied).`,
        fitTags: [withinBudget ? 'Within Budget' : 'Premium Stretch', p.ecoScore >= 85 ? 'High Eco Score' : 'Eco Verified'],
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return {
    engine: 'node-deterministic-fallback (python-ai-offline)',
    querySummary: `${qty} gifts for ${payload.recipientType || 'Employees'} (${payload.occasion || 'Corporate Gifting'}) at INR ${budget}/recipient`,
    totalBudget: budget * qty,
    budgetPerRecipient: budget,
    quantity: qty,
    bulkDiscountPercent: disc,
    recommendations: ranked.slice(0, payload.topK || 6),
    alternatives: ranked.slice(payload.topK || 6, (payload.topK || 6) + 3),
    assumptions: [
      'Calculated using deterministic fallback while Python FastAPI AI service was unreachable.',
    ],
  };
};

export const callAIService = async (endpoint, payload, includeCatalog = true) => {
  let products = [];
  if (includeCatalog) {
    const dbProducts = await Product.find({ availability: { $ne: 'Out of Stock' } })
      .populate('category', 'name')
      .lean();
    products = dbProducts.map(serializeProductForAI);
  }

  const body = includeCatalog ? { ...payload, products } : payload;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(`${AI_URL()}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`AI Service responded with ${response.status}`);
    }
    return await response.json();
  } catch (err) {
    if (endpoint === '/ai/recommendations') {
      return fallbackRecommend(products, payload);
    }
    throw err;
  }
};

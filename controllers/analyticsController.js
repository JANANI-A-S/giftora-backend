import User from '../Models/User.js';
import Company from '../Models/Company.js';
import Product from '../Models/Product.js';
import Order from '../Models/Order.js';
import Quotation from '../Models/Quotation.js';

export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const companyFilter = isAdmin ? {} : { companyId: req.user.companyId };

    const [
      totalUsers,
      totalCompanies,
      totalProducts,
      totalOrders,
      pendingOrders,
      totalQuotations,
      approvedOrConvertedQuotes,
      orders,
      popularProducts,
      recentOrders,
      recentCompanies,
      lowStockProducts,
    ] = await Promise.all([
      isAdmin ? User.countDocuments() : User.countDocuments({ companyId: req.user.companyId }),
      isAdmin ? Company.countDocuments() : 1,
      Product.countDocuments(),
      Order.countDocuments(companyFilter),
      Order.countDocuments({ ...companyFilter, orderStatus: 'Pending' }),
      Quotation.countDocuments(companyFilter),
      Quotation.countDocuments({ ...companyFilter, status: { $in: ['Approved', 'Converted'] } }),
      Order.find({ ...companyFilter, orderStatus: { $ne: 'Cancelled' } }).select('totalAmount createdAt items'),
      Product.find().sort({ popularityCount: -1, ecoScore: -1 }).limit(5).select('name price ecoScore popularityCount categoryName images'),
      Order.find(companyFilter).populate('companyId', 'companyName').sort({ createdAt: -1 }).limit(6),
      isAdmin ? Company.find().sort({ createdAt: -1 }).limit(5) : [],
      Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).limit(6).select('name stock lowStockThreshold availability'),
    ]);

    const totalRevenue = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const avgOrderValue = orders.length ? Math.round(totalRevenue / orders.length) : 0;
    const quotationConversionRate = totalQuotations
      ? Math.round((approvedOrConvertedQuotes / totalQuotations) * 100)
      : 0;

    // Group revenue by month
    const monthlyMap = new Map();
    orders.forEach((o) => {
      const label = new Date(o.createdAt).toLocaleString('en-US', { month: 'short' });
      const prev = monthlyMap.get(label) || { month: label, revenue: 0, orders: 0 };
      prev.revenue += Number(o.totalAmount || 0);
      prev.orders += 1;
      monthlyMap.set(label, prev);
    });

    const monthlyRevenue = Array.from(monthlyMap.values());

    // Sustainability snapshot across catalog
    const allProducts = await Product.find().select('ecoScore carbonFootprintEstimate categoryName');
    const avgCatalogEcoScore = allProducts.length
      ? Math.round(allProducts.reduce((s, p) => s + Number(p.ecoScore || 0), 0) / allProducts.length)
      : 0;

    const categoryMap = new Map();
    allProducts.forEach((p) => {
      const cat = p.categoryName || 'General';
      const entry = categoryMap.get(cat) || { category: cat, count: 0, ecoSum: 0 };
      entry.count += 1;
      entry.ecoSum += Number(p.ecoScore || 0);
      categoryMap.set(cat, entry);
    });
    const categoryBreakdown = Array.from(categoryMap.values()).map((c) => ({
      category: c.category,
      count: c.count,
      avgEcoScore: Math.round(c.ecoSum / c.count),
    }));

    res.status(200).json({
      success: true,
      kpis: {
        totalUsers,
        totalCompanies,
        totalProducts,
        totalOrders,
        pendingOrders,
        totalQuotations,
        totalRevenue,
        avgOrderValue,
        quotationConversionRate,
        avgCatalogEcoScore,
      },
      monthlyRevenue,
      categoryBreakdown,
      popularProducts,
      recentOrders,
      recentCompanies,
      lowStockProducts,
    });
  } catch (err) {
    next(err);
  }
};

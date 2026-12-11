import Category from '../Models/Category.js';

export const CATEGORY_SEED = [
  {
    name: 'Employee Welcome Kits',
    slug: 'employee-welcome-kits',
    description: 'Thoughtfully curated day-one onboarding essentials crafted with recycled and natural materials.',
    image: 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=900&q=80',
    featuredOnLanding: true,
    displayOrder: 1,
  },
  {
    name: 'Festival Hampers',
    slug: 'festival-hampers',
    description: 'Artisanal Diwali, New Year, and seasonal celebration boxes combining gourmet treats and brassware.',
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=900&q=80',
    featuredOnLanding: true,
    displayOrder: 2,
  },
  {
    name: 'Eco-Friendly Gifts',
    slug: 'eco-friendly-gifts',
    description: 'Low-carbon everyday workspace companions crafted from bamboo, cork, terracotta, and recycled cotton.',
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80',
    featuredOnLanding: true,
    displayOrder: 3,
  },
  {
    name: 'Client Appreciation',
    slug: 'client-appreciation',
    description: 'Refined heirloom-grade keepsakes designed to deepen long-term enterprise partnerships.',
    image: 'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=900&q=80',
    featuredOnLanding: true,
    displayOrder: 4,
  },
  {
    name: 'Executive Gifts',
    slug: 'executive-gifts',
    description: 'Boardroom-ready luxury desk accessories, fine leather alternatives, and single-origin reserves.',
    image: 'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=900&q=80',
    featuredOnLanding: true,
    displayOrder: 5,
  },
  {
    name: 'Corporate Event Gifts',
    slug: 'corporate-event-gifts',
    description: 'Bulk-ready conference, offsite, and summit keepsakes built for high-volume branding.',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    featuredOnLanding: true,
    displayOrder: 6,
  },
];

export const seedCategories = async () => {
  const map = {};
  for (const cat of CATEGORY_SEED) {
    let doc = await Category.findOne({ slug: cat.slug });
    if (!doc) {
      doc = await Category.create(cat);
    }
    map[cat.name] = doc;
  }
  return map;
};
